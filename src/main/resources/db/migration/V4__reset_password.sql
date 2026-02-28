-- Reset password for Miche Ouedraogo
-- Password: 1.e#@Kim@.
UPDATE users 
SET password = '$2a$10$gelBbNS2HahAuB3Xq89MpeX4KhGq4lYQKw2GR9CLnrbnS24SLTa9u' 
WHERE nom = 'Ouedraogo' AND prenom = 'Miche';
