---
inclusion: manual
---

# Design system
- Idea: la hoja de respuestas del examen. Toda opción, radio y casilla es una burbuja que se rellena; el simulacro muestra una burbuja por pregunta.
- Tokens en `styles/tokens.css`: petróleo (#0A3A44) y amarillo destacador (#FFCF3F). Acento por área: AWS petróleo claro, PMI ciruela, Scrum ocre, inteligencia artificial índigo. Tema claro y oscuro.
- `.ink`: panel petróleo (encabezado, portada, `PagePanel`); siempre usa los valores oscuros. `.sheet`: hoja clara dentro de un panel `.ink`.
- `SegmentBand`: barra proporcional con datos reales (peso de cada dominio o lecciones por módulo). No usarla como adorno.
- Tipografía servida desde el sitio (`styles/fonts.css`, licencia OFL): Archivo para títulos y Atkinson Hyperlegible Next para texto. Sin servicios de fuentes externos.
- Un solo botón primario por grupo: la acción que la persona hará casi siempre.
- Skip link, foco visible, teclado, contraste AA en ambos temas (axe en e2e) y 375 px sin desplazamiento horizontal.
- Navegación (`components/navigation.ts`): Cursos, Certificaciones y Contacto a la vista de todos. Estudiar y Mi avance aparecen solo con una compra vigente y muestran solo lo comprado.
- `SpaceMenu`: menú lateral de «Mi espacio»; sus secciones están en `SPACE_PAGES` (`components/navigation.ts`). Desde 60rem queda a la vista; en pantallas chicas es un botón que dice dónde estás.
- `CourseCover`: dibujo propio por curso (`assets/covers`), con lo que se trabaja en él y sin texto. Fondo según el área: ciruela, ocre, petróleo o índigo; el amarillo marca un solo punto importante.
- `Emblem`: emblema propio por certificación y curso, sin sigla dentro del dibujo; la sigla va al lado como texto. No usar logos ni insignias de AWS, PMI o Scrum.org, ni parecidos ([PMI](https://www.pmi.org/-/media/pmi/documents/public/pdf/about/press-media/trademark-usage-guidelines-new.pdf), [Scrum.org](https://www.scrum.org/scrumorg-trademark-and-copyright-guidelines)).
