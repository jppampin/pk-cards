---
name: clean-code-semantic
description: Principios de Clean Code de Uncle Bob (nombres, funciones chicas, SLAP, CQS, Boy Scout acotado) y consolidación de ediciones en Execute.
---
# Clean Code Semántico (Etapa Execute)

1. **Ediciones consolidadas:** Planificá todos los cambios de un archivo antes de editar y aplicá ediciones consolidadas en lugar de micro-ediciones secuenciales.
2. **Funciones chicas y SLAP:** Mantené funciones cortas, con un único nivel de abstracción (*Single Level of Abstraction*), máximo 1–2 niveles de anidamiento (usá *early returns* / *guard clauses*) y sin parámetros *flag* booleanos que parten una función en dos comportamientos.
3. **Responsabilidad única y CQS:** Cada módulo/función tiene una sola razón para cambiar; aplicá *Command-Query Separation* (o muta estado o devuelve datos, sin efectos colaterales ocultos).
4. **Nombres con intención:** Usá vocabulario del dominio; evitá abreviaturas crípticas o sufijos vacíos (`Manager`, `Helper`, `Data`, `Util`). Comentá solo el *porqué* (invariantes o decisiones no obvias), nunca el *qué*.
5. **Boy Scout Rule acotado:** Dejá el código que tocás un poco más limpio, pero **únicamente** dentro del alcance de los archivos del plan (`touched-scope discipline`).
6. **Fallos explícitos y YAGNI:** No silencies excepciones; propagá o devolvé errores contextualizados. No crees abstracciones especulativas para un solo caso de uso.
