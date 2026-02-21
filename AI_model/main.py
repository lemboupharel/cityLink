from fastapi import FastAPI, File, UploadFile, HTTPException
from fastapi.responses import JSONResponse
from ultralytics import YOLO
import cv2
import numpy as np
from PIL import Image
import io
import os
import base64

app = FastAPI(title="CityLink AI Classification Service", version="1.0.0")

# Global model variable
model = None

# Global model variable
model = None

@app.on_event("startup")
async def load_model():
    """Load YOLOv8 model at startup"""
    global model
    try:
        model_path = os.path.join(os.path.dirname(__file__), "weights", "best.pt")
        
        if not os.path.exists(model_path):
            print(f"⚠️  Model not found at {model_path}, trying alternative...")
            # Try yolov8n as fallback
            model_path = "yolov8n.pt"
        
        model = YOLO(model_path)
        print(f"✓ YOLOv8 model loaded successfully from {model_path}")
    except Exception as e:
        print(f"✗ Error loading model: {e}")
        raise

@app.get("/")
async def root():
    """Root endpoint"""
    return {
        "service": "CityLink AI Classification",
        "status": "running",
        "model_loaded": model is not None
    }

@app.get("/health")
async def health_check():
    """Health check endpoint"""
    return {
        "status": "OK",
        "model_loaded": model is not None
    }

@app.post("/classify")
async def classify_waste(file: UploadFile = File(...)):
    """
    Classify waste image using YOLOv8
    
    Args:
        file: Image file (JPEG, PNG, WebP)
    
    Returns:
        JSON with waste_type and confidence
    """
    if model is None:
        raise HTTPException(status_code=500, detail="Model not loaded")
    
    # Validate file type
    allowed_types = ["image/jpeg", "image/jpg", "image/png", "image/webp"]
    if file.content_type not in allowed_types:
        raise HTTPException(
            status_code=400,
            detail="Invalid file type. Only JPEG, PNG, and WebP are allowed."
        )
    
    try:
        # Read image file
        contents = await file.read()
        
        # Convert to PIL Image
        image = Image.open(io.BytesIO(contents))
        
        # Convert to RGB if necessary
        if image.mode != 'RGB':
            image = image.convert('RGB')
        
        # Convert to numpy array
        img_array = np.array(image)
        
        # Resize image for faster inference (maintain aspect ratio)
        max_size = 640
        height, width = img_array.shape[:2]
        
        if max(height, width) > max_size:
            scale = max_size / max(height, width)
            new_width = int(width * scale)
            new_height = int(height * scale)
            img_array = cv2.resize(img_array, (new_width, new_height))
        
        # Run inference
        results = model(img_array, conf=0.25, verbose=False)
        
        # Prepare response
        response_data = {
            "waste_type": "unknown",
            "confidence": 0.0,
            "image_base64": None
        }

        # Handle detections
        if len(results) > 0:
            # Generate annotated image
            annotated_frame = results[0].plot()
            
            # Convert BGR (OpenCV) to RGB (PIL) for base64 encoding
            annotated_img = Image.fromarray(cv2.cvtColor(annotated_frame, cv2.COLOR_BGR2RGB))
            buffered = io.BytesIO()
            annotated_img.save(buffered, format="JPEG")
            img_str = base64.b64encode(buffered.getvalue()).decode()
            response_data["image_base64"] = f"data:image/jpeg;base64,{img_str}"

            if len(results[0].boxes) > 0:
                # Get the detection with highest confidence
                boxes = results[0].boxes
                confidences = boxes.conf.cpu().numpy()
                classes = boxes.cls.cpu().numpy()
                
                # Get index of highest confidence detection
                max_conf_idx = np.argmax(confidences)
                
                best_class = int(classes[max_conf_idx])
                best_confidence = float(confidences[max_conf_idx])
                
                # Map class index to waste type using model's own names
                response_data["waste_type"] = model.names.get(best_class, "unknown")
                response_data["confidence"] = round(best_confidence, 3)
                response_data["all_detections"] = [
                    {
                        "class": model.names.get(int(cls), "unknown"),
                        "confidence": round(float(conf), 3)
                    }
                    for cls, conf in zip(classes, confidences)
                ]
            else:
                response_data["message"] = "No waste detected in image"
        
        return JSONResponse(content=response_data)
    
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Error processing image: {str(e)}"
        )

if __name__ == "__main__":
    import uvicorn
    
    # Bind to 0.0.0.0 to be accessible within Docker network
    uvicorn.run(
        app,
        host="0.0.0.0",
        port=8001,
        log_level="info"
    )
