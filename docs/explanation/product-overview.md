# Visión del Producto: PokéVault

**PokéVault (`pk-cards`)** es un juego coleccionable de simulación de cartas Pokémon TCG creado para disfrutarse en **Android y PC** con estética lúdica, animaciones táctiles y cero fricción (sin cuentas, sin anuncios, sin compras con dinero real y 100% jugable sin internet).

---

## Público y experiencia objetivo

Pensado para niñas, niños y coleccionistas fanáticos de Pokémon que disfrutan la emoción de:
- **Rasgar sobres metalizados** y abrir **Cofres Mystery Box** (Bronce, Plata, Oro, Mítica).
- **Sentir la intriga** al voltear cada carta boca abajo con siluetas, temblor, amagues de transformación cromática y un destello de clímax antes de descubrir qué Pokémon salió.
- **Coleccionar en un álbum físico** con tapa personalizable, anillos metálicos, hojas de 9 bolsillos y espacios vacíos numerados que motivan a completar cada expansión.
- **Inspeccionar cartas reales con lupa** (`1×–3×`) para detectar si salieron *Pack Fresh* o con fallas físicas de fábrica antes de enviarlas al **Laboratorio de Gradeo** en busca de una nota **PSA/BGS/PKA 10**.

---

## Alcance funcional vigente

| Área | Capacidades implementadas |
|---|---|
| **Tienda** | 7 expansiones (1.316 cartas en español offline) + 4 Mystery Boxes con recompensas garantizadas y chance de *Slab* pre-gradeado |
| **Apertura** | Rasgado táctil/clic, mazo boca abajo, volteo 3D (`rotateY`), secuencia evolución (silueta + amagues + destello frontal `z-30`) y resumen |
| **Álbum** | Carpeta personalizable (4 colores), hojas `3×3` (doble hoja en PC, swipe en Android), espacios vacíos numerados, vitrina de *Slabs* y búsqueda/filtros |
| **Inspección y Gradeo** | 5 tipos de fallas físicas visibles, Lupa `1×–3×` con guía de centrado y PokéLab animado (`PKA`/`PSA`/`BGS`, notas `2–10 Pristine`) |
| **Economía y Progreso** | Monedas virtuales, regalo diario con racha, 8 misiones, venta inteligente de repetidas, switch **Modo Libre**, verificación opcional de precios online y respaldo JSON |
