# Mecánicas de Juego, Fallas Físicas y Gradeo

Resumen de las reglas de simulación implementadas en `src/domain/services/`. Ver también [ADR-0004](../adr/ADR-0004-physical-condition-defects-and-grading.md).

---

## 1. Apertura de Sobres y Coreografía de Intriga

Cada sobre (`openBoosterPack`) genera **10 cartas**: 4 Comunes, 3 Infrecuentes, 1 Energía/Bonus, 1 Reverse Holo y 1 Slot *Hit* ponderado (`Rare`, `Holo Rare`, `Ultra Rare` o `Secret Rare`).

Las 4 **Mystery Boxes** (`Bronce`, `Plata`, `Oro`, `Mítica`) combinan `1` a `4` sobres, monedas bonus y una carta estrella garantizada con probabilidad creciente (`10%` hasta `100%`) de llegar ya encapsulada en un *Slab* nota `8–10`.

Al revelar cada carta en `PackOpeningModal.tsx`, la secuencia construye anticipación antes del destello:

```mermaid
flowchart TB
    Sealed["Sobre 3D sellado<br/>(Rasgar tira)"]
    Back["Carta boca abajo<br/>(Aura de rareza)"]
    Charge["Silueta + Temblor<br/>+ Amagues de color"]
    Whiteout["Destello Clímax<br/>(Blanco/Dorado z-30)"]
    Reveal["Aparición a color<br/>+ Holo 3D"]

    Sealed --> Back
    Back --> Charge
    Charge --> Whiteout
    Whiteout --> Reveal
```

- **Común / Infrecuente:** `1.35s` de carga con 2 amagues cromáticos rápidos antes del destello de clímax (`280ms`).
- **Rara / Holo / Ultra / Secreta / Slab:** `2.15s` de carga acelerada con 4 amagues cromáticos, anillos implosivos y pulso ascendente tipo evolución antes del destello frontal.

---

## 2. Fallas Físicas, Lupa y Gradeo Realista

Al salir de un sobre, `rollCardCondition` asigna un estado físico determinista a la carta:

| Perfil físico | Probabilidad aprox. | Efecto típico en gradeo |
|---|---:|---|
| **Pack Fresh** (`0` fallas) | ~20% | Candidata real a **Gem Mint 10** o **Pristine 10 Black Label** |
| **1 falla menor** | ~36% | Suele obtener **8 – 9.5** |
| **1–2 fallas leves/moderadas** | ~28% | Suele obtener **6 – 8** |
| **2–3 fallas moderadas/fuertes** | ~16% | Suele obtener **3 – 7** |

Tipos de fallas visibles en `PokemonCardView.tsx` e inspeccionables en `CardZoomModal.tsx` (`1×–3×`):
- `off_center` (descentrado de marco), `whitened_corners` (esquinas blanqueadas), `edge_wear` (desgaste/silvering en bordes), `surface_scratch` (rayón diagonal) y `print_line` (línea horizontal de impresión).

```mermaid
flowchart TB
    Pull["Carta obtenida"]
    Cond["conditionEngine<br/>(0 a 3 fallas)"]
    Loupe["Lupa 1x–3x<br/>(Guía centrado)"]
    Lab["PokéLab<br/>(PKA / PSA / BGS)"]
    Grade["gradingEngine<br/>(Penaliza sub-notas)"]
    Slab["Slab certificado<br/>(Multiplica valor)"]

    Pull --> Cond
    Cond --> Loupe
    Loupe --> Lab
    Lab --> Grade
    Grade --> Slab
```

---

## 3. Fórmula de Valuación y Economía (`valuationEngine.ts`)

```text
Valor USD = baseMarketValueUsd × finishMultiplier × gradeMultiplier
Precio de venta (monedas) = max(5, round(Valor USD × 25 × 0.70))
```

- **Acabado:** `normal ×1`, `reverse_holo ×1.35`, `holo ×1.8`, `full_art ×2.6`.
- **Gradeo:** `10 Pristine ×8.0`, `10 Gem Mint ×4.5`, `9 ×2.0`, `8 ×1.35`, `7 ×1.05`, `6 ×0.85`, `5 ×0.72`, `4 ×0.60`, `<=3 ×0.50`.
- **Modo Libre:** interruptor opcional en el HUD que elimina los costos de sobres, Mystery Boxes y gradeo sin alterar las monedas ni los logros.
