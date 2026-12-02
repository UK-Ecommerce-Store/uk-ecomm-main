-- Add image_url column to categories table (nullable, like products)
ALTER TABLE categories ADD COLUMN image_url text;

-- Optional: Create index for active categories with images
CREATE INDEX idx_categories_active_image ON categories (active) WHERE image_url IS NOT NULL;