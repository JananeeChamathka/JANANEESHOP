-- Saved cake costings retain their own ingredient details and prices.
-- Abort the migration if any saved costing is missing its historical values.
CREATE TABLE ingredient_cleanup_guard (
  incomplete_costings INTEGER NOT NULL CHECK (incomplete_costings = 0)
);
INSERT INTO ingredient_cleanup_guard
SELECT count(*)
FROM cake_costings AS costing
WHERE json_type(costing.data, '$.totalCents') IS NOT 'integer'
   OR json_type(costing.data, '$.lines') IS NOT 'array'
   OR json_array_length(costing.data, '$.lines') = 0
   OR EXISTS (
     SELECT 1
     FROM json_each(costing.data, '$.lines') AS line
     WHERE json_type(line.value, '$.ingredientId') IS NOT 'text'
        OR json_type(line.value, '$.name') IS NOT 'text'
        OR coalesce(json_type(line.value, '$.quantity'), '') NOT IN ('integer', 'real')
        OR json_type(line.value, '$.unit') IS NOT 'text'
        OR coalesce(json_type(line.value, '$.purchaseQuantity'), '') NOT IN ('integer', 'real')
        OR json_type(line.value, '$.purchaseUnit') IS NOT 'text'
        OR coalesce(json_type(line.value, '$.purchasePrice'), '') NOT IN ('integer', 'real')
        OR json_type(line.value, '$.costCents') IS NOT 'integer'
   );
DELETE FROM ingredients;
DROP TABLE ingredient_cleanup_guard;
