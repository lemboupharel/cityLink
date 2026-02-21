-- CityLink Database Schema
-- PostgreSQL with PostGIS extension for geospatial data

-- Enable PostGIS extension
CREATE EXTENSION IF NOT EXISTS postgis;

-- Users table
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(100) UNIQUE NOT NULL,
    pin_hash VARCHAR(255) NOT NULL,
    role VARCHAR(50) DEFAULT 'citizen' CHECK (role IN ('citizen', 'agency', 'admin')),
    reputation INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Dumps table (illegal waste dumps)
CREATE TABLE dumps (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    location GEOGRAPHY(POINT, 4326) NOT NULL,
    image_url VARCHAR(500) NOT NULL,
    waste_type VARCHAR(100),
    confidence REAL,
    status VARCHAR(50) DEFAULT 'pending' CHECK (status IN ('pending', 'verified', 'cleaned')),
    verification_count INTEGER DEFAULT 1,
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create GIST index for spatial queries on dumps
CREATE INDEX idx_dumps_location ON dumps USING GIST(location);

-- Dump verifications tracking table
CREATE TABLE dump_verifications (
    id SERIAL PRIMARY KEY,
    dump_id INTEGER REFERENCES dumps(id) ON DELETE CASCADE,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    image_hash VARCHAR(64) NOT NULL,
    location GEOGRAPHY(POINT, 4326) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(dump_id, user_id)
);

-- Create GIST index for spatial queries on dump verifications
CREATE INDEX idx_dump_verifications_location ON dump_verifications USING GIST(location);

-- Tanks table (waste collection tanks)
CREATE TABLE tanks (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    location GEOGRAPHY(POINT, 4326) NOT NULL,
    image_url VARCHAR(500) NOT NULL,
    tank_type VARCHAR(100),
    fill_level VARCHAR(50) CHECK (fill_level IN ('empty', 'low', 'medium', 'high', 'full')),
    status VARCHAR(50) DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'serviced')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create GIST index for spatial queries on tanks
CREATE INDEX idx_tanks_location ON tanks USING GIST(location);

-- Recyclables table
CREATE TABLE recyclables (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    location GEOGRAPHY(POINT, 4326) NOT NULL,
    description TEXT NOT NULL,
    image_url VARCHAR(500),
    category VARCHAR(100),
    status VARCHAR(50) DEFAULT 'open' CHECK (status IN ('open', 'claimed', 'delivered', 'cancelled')),
    claimed_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
    claimed_at TIMESTAMP,
    delivered_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create GIST index for spatial queries on recyclables
CREATE INDEX idx_recyclables_location ON recyclables USING GIST(location);

-- Agencies table
CREATE TABLE agencies (
    id SERIAL PRIMARY KEY,
    name VARCHAR(200) NOT NULL,
    location GEOGRAPHY(POINT, 4326) NOT NULL,
    contact VARCHAR(200),
    email VARCHAR(200),
    phone VARCHAR(50),
    agency_type VARCHAR(100) CHECK (agency_type IN ('waste_management', 'recycling', 'environmental', 'municipal')),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create GIST index for spatial queries on agencies
CREATE INDEX idx_agencies_location ON agencies USING GIST(location);

-- Reputation history table (optional, for tracking reputation changes)
CREATE TABLE reputation_history (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    action_type VARCHAR(100) NOT NULL,
    points INTEGER NOT NULL,
    reference_id INTEGER,
    reference_type VARCHAR(50),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for performance
CREATE INDEX idx_dumps_status ON dumps(status);
CREATE INDEX idx_dumps_user_id ON dumps(user_id);
CREATE INDEX idx_tanks_status ON tanks(status);
CREATE INDEX idx_recyclables_status ON recyclables(status);
CREATE INDEX idx_recyclables_claimed_by ON recyclables(claimed_by);
CREATE INDEX idx_users_username ON users(username);

-- Insert sample agency data
INSERT INTO agencies (name, location, contact, email, phone, agency_type) VALUES
('Municipal Waste Department', ST_GeogFromText('POINT(3.8480 11.5021)'), 'Main Office', 'waste@city.gov', '+237-600-000-001', 'waste_management'),
('Recycling Center North', ST_GeogFromText('POINT(3.8580 11.5121)'), 'North Branch', 'recycle.north@city.gov', '+237-600-000-002', 'recycling'),
('Environmental Protection Agency', ST_GeogFromText('POINT(3.8380 11.4921)'), 'HQ', 'epa@city.gov', '+237-600-000-003', 'environmental');

-- Create function to update reputation
CREATE OR REPLACE FUNCTION update_user_reputation(
    p_user_id INTEGER,
    p_points INTEGER,
    p_action_type VARCHAR,
    p_reference_id INTEGER DEFAULT NULL,
    p_reference_type VARCHAR DEFAULT NULL
) RETURNS VOID AS $$
BEGIN
    -- Update user reputation
    UPDATE users 
    SET reputation = reputation + p_points
    WHERE id = p_user_id;
    
    -- Log the reputation change
    INSERT INTO reputation_history (user_id, action_type, points, reference_id, reference_type)
    VALUES (p_user_id, p_action_type, p_points, p_reference_id, p_reference_type);
END;
$$ LANGUAGE plpgsql;

-- Create function to auto-verify dumps
CREATE OR REPLACE FUNCTION check_dump_verification() RETURNS TRIGGER AS $$
DECLARE
    v_count INTEGER;
    v_dump_location GEOGRAPHY;
BEGIN
    -- Get the dump location
    SELECT location INTO v_dump_location
    FROM dumps
    WHERE id = NEW.dump_id;
    
    -- Count distinct verifications within 20m radius
    SELECT COUNT(DISTINCT dv.user_id) INTO v_count
    FROM dump_verifications dv
    WHERE dv.dump_id = NEW.dump_id
    AND ST_DWithin(dv.location, v_dump_location, 20);
    
    -- If 2 or more distinct users verified, update dump status
    IF v_count >= 2 THEN
        UPDATE dumps
        SET status = 'verified',
            verification_count = v_count
        WHERE id = NEW.dump_id;
        
        -- Award reputation points to all verifiers
        PERFORM update_user_reputation(
            dv.user_id,
            10,
            'dump_verification',
            NEW.dump_id,
            'dump'
        )
        FROM dump_verifications dv
        WHERE dv.dump_id = NEW.dump_id;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for auto-verification
CREATE TRIGGER trigger_check_dump_verification
AFTER INSERT ON dump_verifications
FOR EACH ROW
EXECUTE FUNCTION check_dump_verification();

-- Comments for documentation
COMMENT ON TABLE users IS 'User accounts with authentication and reputation tracking';
COMMENT ON TABLE dumps IS 'Illegal waste dump reports with AI classification';
COMMENT ON TABLE dump_verifications IS 'Multiple user verifications for dumps';
COMMENT ON TABLE tanks IS 'Waste collection tank reports';
COMMENT ON TABLE recyclables IS 'Recyclable item declarations and claims';
COMMENT ON TABLE agencies IS 'Government and municipal waste management agencies';
COMMENT ON COLUMN dumps.location IS 'PostGIS geography point (longitude, latitude)';
COMMENT ON COLUMN dumps.verification_count IS 'Number of distinct users who verified this dump';
COMMENT ON COLUMN dumps.waste_type IS 'AI-classified waste category';
COMMENT ON COLUMN dumps.confidence IS 'AI classification confidence score (0-1)';
