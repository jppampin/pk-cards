---
name: clean-architecture
description: Principios de Clean Architecture de Robert C. Martin (Dependency Rule, capas, puertos/adaptadores, SOLID) para diseñar fronteras en /plan antes de escribir código.
---
# Clean Architecture (Etapa /plan)

Aplicá estos principios al diseñar nuevos módulos, servicios o refactors estructurales antes de pasar a ejecución:

1. **Dependency Rule (Regla de Dependencia):** Las dependencias del código fuente apuntan siempre hacia adentro (`Frameworks/Adapters -> Use Cases -> Entities`). Ningún círculo interno puede importar clases, tipos o anotaciones de un círculo externo (ni ORM, ni HTTP/CLI, ni SDKs externos).
2. **Entidades vs. Casos de Uso:**
   - **Entities:** Reglas de negocio puras del dominio (independientes de la aplicación y de la DB).
   - **Use Cases (Interactors):** Orquestan una operación puntual (`CreateOrder`, `ApproveExpense`) usando puertos de entrada/salida y DTOs simples, nunca modelos de ORM ni objetos `Request`/`Response` del framework.
3. **Adaptadores y Humble Object:**
   - Los controladores, presenters y gateways/repositorios viven en la capa de adaptadores. La capa interna define la interfaz (puerto) y la externa la implementa (Dependency Inversion).
   - Separá la lógica testeable de la infraestructura difícil de testear (*Humble Object*).
   - Cableá las implementaciones concretas únicamente en el *Composition Root* (`main` / bootstrap).
4. **Fronteras con criterio YAGNI:** Dibujá fronteras completas (interfaces recíprocas) en puntos de volatilidad real (DB, colas, APIs externas, UI). Para casos simples sin volatilidad, usá fronteras parciales (una función pura o estrategia) y evitá microservicios prematuros que repliquen un monolito distribuido.
5. **Checklist rápido de arquitectura:**
   - ¿Se pueden testear las reglas de negocio sin DB, web server ni framework?
   - ¿El grafo de módulos es acíclico (ADP)?
   - ¿Los datos que cruzan fronteras son DTOs planos en lugar de entidades acopladas al esquema?
