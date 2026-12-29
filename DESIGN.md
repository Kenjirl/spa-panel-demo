# Design

A daily work tool for spa staff on a phone and a computer. Quiet, with one accent colour.
Dial: ENERGY 1 / RHYTHM 2 / MOTION 1.

| Decision | Reason |
|---|---|
| Blue is the only accent | Used for the main action, the current item and "now", nowhere else |
| Light and dark both ship, following the device by default | Staff work in bright rooms and in the evening |
| Figtree for everything | Clear at small sizes, with even-width numbers for times and prices |
| Small radius (0.5rem), no shadows on cards | Closer to an appointment book than an app store |
| The spa's name as text | A placeholder. Put a logo in `src/components/brand.tsx` and `src/app/icon.svg` |

Colours live in `src/app/globals.css`. Text pairs meet WCAG AA (4.5:1), control borders 3:1.

Visit status always shows its word, never colour alone: Booking blue, Hadir emerald, Tidak Datang red, Batal grey.
