# GitHub + Netlify (paso a paso)

## 1. Subir el repo a GitHub
```bash
git remote add origin https://github.com/dasanmos/estudia-mvp.git
git push -u origin master developer
```
(Si usas el zip de entrega: `unzip estudia-mvp.zip` ya trae la carpeta `.git` con ambas ramas.)
En GitHub → Settings → Branches: deja `master` como rama predeterminada.

## 2. Netlify
1. app.netlify.com → **Add new site → Import an existing project → GitHub → dasanmos/estudia-mvp**.
2. Production branch: `master`. Los ajustes (base `frontend`, comando `npm run build`, carpeta `dist`) los lee `netlify.toml`.
3. Site configuration → Build & deploy → Branches: activa **Branch deploys** para `developer` (URL de pruebas) y Deploy Previews.
4. Sin repo: arrastra la carpeta `sitio-listo` a app.netlify.com/drop.

## 3. Figma
Prototipo en Figma: https://www.figma.com/design/Wq3UYlkgRjXhyEIMkLxFZe (wireframes SVG en `docs/figma/`).
Nombre sugerido del sitio en Netlify: `ficha360-apex`.
