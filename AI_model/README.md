# CityLink AI Classification Service

FastAPI microservice for waste classification using YOLOv8.

## Setup

1. Install dependencies:
```bash
pip install -r requirements.txt
```

2. Ensure model weights are in `weights/best.pt`

3. Run the service:
```bash
python main.py
```

Or with uvicorn:
```bash
uvicorn main:app --host 127.0.0.1 --port 8001
```

## API Endpoints

### POST /classify

Classify waste in an image.

**Request:**
- Method: POST
- Content-Type: multipart/form-data
- Body: `file` (image file)

**Response:**
```json
{
  "waste_type": "plastic",
  "confidence": 0.856
}
```

### GET /health

Health check endpoint.

## Security

The service binds to `127.0.0.1` only and is not exposed publicly. It should only be accessed by the backend API internally.
