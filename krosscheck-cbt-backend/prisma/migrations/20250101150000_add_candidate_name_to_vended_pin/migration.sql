-- Add candidateName column to VendedPin table
ALTER TABLE \"VendedPin\" ADD COLUMN IF NOT EXISTS \"candidateName\" TEXT;
