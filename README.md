# Tone-E — Entrenador Vocal Interactivo

**Tone-E** es una aplicación web diseñada para aprender a cantar desde cero usando únicamente tu navegador y micrófono (100% Web Audio API, sin registro ni servidores).

## Qué incluye

- **Calibración de rango vocal**: mide tu nota más grave y más aguda cómodas (o elige un perfil rápido: Voz Grave, Media o Aguda) y transpone automáticamente todos los ejercicios a tu tesitura.
- **Ruta guiada de 5 niveles (15 ejercicios)**: desde notas sostenidas e intervalos básicos hasta escalas cortas, arpegios y frases melódicas reconocibles.
- **Detección de tono en tiempo real (YIN)**: gráfica tipo *piano roll* a 60 fps, medidor analógico-digital de cents (`-50¢` a `+50¢`) y flechas de guía en vivo.
- **Evaluación técnica y diagnóstico claro**:
  - Qué hiciste bien vs. qué salió mal y cómo corregirlo en lenguaje sencillo.
  - Métricas de **Afinación**, **Estabilidad ($\sigma$)**, **Ritmo y ataque** (incluye detección de *scooping*), **Control de aire** y **error de octava**.
  - Selector de exigencia (`Principiante` / `Normal` / `Estricto`) y notación flexible (`Do4 · C4`, `Do4` o `C4`).
  - Reproducción de tu propia grabación sincronizada sobre la gráfica vocal + tabla técnica nota por nota.
- **Afinador visual libre**: medidor en vivo, historial de los últimos 9 segundos, teclado de referencia interactivo y ajuste de compuerta de ruido.
- **Progreso local**: guarda tu rango vocal, mejores marcas y últimas 60 sesiones en `localStorage`.

## Desarrollo local

```bash
npm install
npm run dev
```

## Pruebas y compilación

```bash
npm test
npm run build
```

## Despliegue

El repositorio incluye [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) para compilar, probar y publicar automáticamente en **GitHub Pages** cada vez que se actualiza la rama `main`.
