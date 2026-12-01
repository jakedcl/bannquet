# Old adkmap pins (raw)

Raw export of Jake's old adkmap pins (Adirondacks, NY), copied from `~/Dev/ny_pins` on Nov 10, 2026.
1,177 pins in 11 files. Each pin: `name`, `coordinates` ([lng, lat]), `elevation` (feet, string or null), `type`, `source`.

`deep-match.csv` is the source of truth for import (verdict column). `import.sql` is generated;
see PR / `scripts/import-adk-pins.ts`. Import applies on preview first, then main at merge.
