
Objetivos
•	Aplicar autorización basada en roles y reglas de acceso coherentes con el dominio.
•	Estandarizar errores y respuestas transversales de la API.
•	Documentar y probar los flujos críticos antes de integrarlos con el cliente web.
Descripción general
Convertir la API autenticada en un servicio verificable y utilizable por otros equipos. La etapa exige reglas de autorización, manejo transversal de respuestas, documentación OpenAPI y pruebas automatizadas de los flujos críticos.
Requisitos técnicos de la etapa
Todos los puntos son obligatorios y se acumulan sobre las etapas anteriores. El grupo puede elegir su temática, pero debe demostrar estos requisitos con su propio dominio.
1. Continuidad. Mantener operativos los requisitos de las Etapas 1 y 2. Resolver las observaciones recibidas y registrar los cambios relevantes en el README o changelog.
2. Roles y autorización. Definir al menos dos roles. Implementar decorador de roles y guard de autorización; cada operación sensible debe declarar quién puede ejecutarla. Proteger también la modificación o eliminación de recursos propios cuando aplique.
3. Manejo transversal. Aplicar un formato consistente para errores. Incorporar al menos un filtro, pipe o interceptor global con una responsabilidad clara y sin ocultar errores de programación.
4. Swagger OpenAPI. Publicar Swagger con título, versión, autenticación Bearer, DTOs, parámetros de consulta, respuestas esperadas y ejemplos de los endpoints principales.
5. Pruebas unitarias. Crear pruebas Jest para servicios con mocks de repositorios. Cubrir al menos tres reglas de negocio o casos de error significativos.
6. Pruebas E2E. Crear pruebas de integración HTTP para, como mínimo, validación inválida, login, ruta protegida sin token, acceso por rol y una operación CRUD crítica.
7. Calidad del repositorio. Mantener scripts de prueba y compilación, documentación de cómo ejecutarlos y commits atribuibles a los integrantes.
