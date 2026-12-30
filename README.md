# Coast Run

A 3D seaside racing game built with three.js. Two cars: a red coupe and the Kurogane Raijin S92.

**Controls:** ↑ accelerate, ↓ brake, ← → steer (on-screen buttons on phones). Reach the finish line at 1500 m.

## Play
- **GitHub Pages:** Settings → Pages → Deploy from a branch → `main`, folder `/ (root)`.
- **Locally:** run `python3 -m http.server` and open http://localhost:8000

The game needs internet: three.js loads from jsDelivr, and photo scans from Poly Haven (CC0). If the scans fail, it draws its own surfaces.

## Change and rebuild
`index.html` is generated, so edit the files in `src/`, then:

    npm install
    npm run build

## Credits
- three.js (MIT)
- Graphics kit in `src/kit/`, from the "make-it-realistic" guide (free to use and change), with fixes for PDF line wrapping
- Poly Haven textures and sky (CC0)
