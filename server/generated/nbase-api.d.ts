// Generado por `bun run generate:nbase-api` desde server/generated/nbase-openapi.json. No editar.

export interface paths {
    "/api/v1/audit-events": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Listar eventos de auditoría
         * @description Listado paginado, del más reciente al más antiguo. `action` filtra por una acción exacta o, si termina en punto, por prefijo (`user.`). El actor se muestra aunque su cuenta se haya eliminado.
         */
        get: operations["AuditController_findAll_v1"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/users/me/activity": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Consultar la actividad propia
         * @description Eventos que realizó la cuenta autenticada o que la afectan, como un cambio de roles o un intento fallido de inicio de sesión, del más reciente al más antiguo. No incluye los cierres de sesión. La IP y el navegador solo se informan en las acciones propias y en las que ocurrieron sin sesión.
         */
        get: operations["ActivityController_findMine_v1"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/auth/register": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Registrar una cuenta
         * @description Crea una cuenta con contraseña y el rol USUARIO, y abre una sesión con ella.
         */
        post: operations["AuthController_register_v1"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/auth/login": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Iniciar sesión con correo y contraseña
         * @description Devuelve la sesión (usuario, rol activo y permisos) y un par de tokens. Tras `LOGIN_MAX_ATTEMPTS` intentos fallidos seguidos, la cuenta se bloquea durante `LOGIN_LOCK_MINUTES` minutos.
         */
        post: operations["AuthController_login_v1"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/auth/refresh": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Renovar la sesión
         * @description Entrega un par de tokens nuevo y revoca el refresh token enviado (rotación): cada refresh token sirve una sola vez.
         */
        post: operations["AuthController_refresh_v1"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/auth/switch-role": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Cambiar el rol activo
         * @description Continúa la sesión con otro de los roles asignados al usuario. Rota el refresh token igual que la renovación; los permisos de la respuesta son los del rol nuevo.
         */
        post: operations["AuthController_switchRole_v1"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/auth/logout": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Cerrar sesión
         * @description Revoca el refresh token enviado. Si la sesión se abrió con Ciudadanía Digital, la respuesta incluye `endSessionUrl` para cerrar también la sesión en el proveedor.
         */
        post: operations["AuthController_logout_v1"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/auth/logout-all": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Cerrar todas las sesiones
         * @description Revoca todos los refresh tokens de la cuenta autenticada. Los access tokens emitidos siguen válidos hasta que expiran.
         */
        post: operations["AuthController_logoutAll_v1"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/auth/me": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Consultar la sesión actual
         * @description Usuario autenticado, rol activo y permisos de ese rol.
         */
        get: operations["AuthController_me_v1"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/auth/ciudadania/login": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Iniciar sesión con Ciudadanía Digital
         * @description Redirige a la página de autorización del proveedor y guarda la transacción (state, nonce y PKCE) en una cookie. Abrir como navegación del navegador, no con fetch.
         */
        get: operations["CiudadaniaController_login_v1"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/auth/ciudadania/callback": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Completar el inicio de sesión con Ciudadanía Digital
         * @description Recibe los parámetros que el proveedor envía a la `redirect_uri`. Puede ser la propia `redirect_uri` registrada o la página del frontend registrada como tal, que reenvía su query string con las credenciales (cookie de la transacción). Cada intento se acepta una sola vez.
         */
        get: operations["CiudadaniaController_callback_v1"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/users/me": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Consultar la cuenta propia
         * @description Datos de la cuenta autenticada.
         */
        get: operations["UsersController_getMe_v1"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/users/me/password": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        /**
         * Cambiar la contraseña propia
         * @description Cambia la contraseña y revoca todas las sesiones de la cuenta: hay que iniciar sesión de nuevo.
         */
        patch: operations["UsersController_changePassword_v1"];
        trace?: never;
    };
    "/api/v1/users/me/photo": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        /**
         * Subir la foto de perfil
         * @description Reemplaza la foto de la cuenta propia. Se guarda recortada a 512 × 512 px en formato WebP.
         */
        put: operations["UsersController_uploadPhoto_v1"];
        post?: never;
        /**
         * Eliminar la foto de perfil
         * @description Quita la foto de la cuenta propia.
         */
        delete: operations["UsersController_removePhoto_v1"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/users/me/cover": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        /**
         * Subir la portada del perfil
         * @description Reemplaza la portada de la cuenta propia. Se guarda recortada a 1500 × 500 px en formato WebP.
         */
        put: operations["UsersController_uploadCover_v1"];
        post?: never;
        /**
         * Eliminar la portada del perfil
         * @description Quita la portada de la cuenta propia.
         */
        delete: operations["UsersController_removeCover_v1"];
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/users": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Listar usuarios
         * @description Listado paginado con búsqueda y filtros.
         */
        get: operations["UsersController_findAll_v1"];
        put?: never;
        /**
         * Crear un usuario
         * @description Sin contraseña, el usuario ingresa solo con Ciudadanía Digital.
         */
        post: operations["UsersController_create_v1"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/users/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Consultar un usuario
         * @description La cuenta propia, o cualquiera con el permiso `users:read`.
         */
        get: operations["UsersController_findById_v1"];
        put?: never;
        post?: never;
        /**
         * Eliminar un usuario
         * @description Eliminación lógica: la cuenta deja de existir para la aplicación, se cierran sus sesiones y se borra su foto; su correo y su documento se pueden volver a usar. La cuenta propia, o cualquiera con `users:manage`.
         */
        delete: operations["UsersController_remove_v1"];
        options?: never;
        head?: never;
        /**
         * Actualizar un usuario
         * @description Datos de la cuenta propia, o de cualquier usuario con `users:manage`. Ese permiso es necesario para cambiar el estado, el documento de identidad y los roles; los roles se reemplazan en la misma transacción. En las cuentas de Ciudadanía Digital, los datos personales se sincronizan desde el proveedor y no se editan.
         */
        patch: operations["UsersController_update_v1"];
        trace?: never;
    };
    "/api/v1/users/{id}/photo": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Descargar la foto de perfil
         * @description La foto propia, o cualquiera con el permiso `users:read`.
         */
        get: operations["UsersController_getPhoto_v1"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/users/{id}/cover": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Descargar la portada del perfil
         * @description La portada propia, o cualquiera con el permiso `users:read`.
         */
        get: operations["UsersController_getCover_v1"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/users/{id}/roles": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        /**
         * Reemplazar los roles de un usuario
         * @description Los roles enviados reemplazan a los asignados. El primero es el rol con el que inicia la sesión.
         */
        put: operations["UsersController_setRoles_v1"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/users/{id}/unlock": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Desbloquear una cuenta
         * @description Levanta el bloqueo por intentos fallidos de inicio de sesión antes de que venza.
         */
        post: operations["UsersController_unlock_v1"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/roles/permissions": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Catálogo de permisos
         * @description Permisos que se pueden asignar a un rol.
         */
        get: operations["RolesController_permissions_v1"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/roles": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Listar roles
         * @description Roles con sus permisos y la cantidad de usuarios asignados.
         */
        get: operations["RolesController_findAll_v1"];
        put?: never;
        /**
         * Crear un rol
         * @description El código no cambia después de crearlo.
         */
        post: operations["RolesController_create_v1"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/roles/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Consultar un rol
         * @description Rol con sus permisos y la cantidad de usuarios asignados.
         */
        get: operations["RolesController_findById_v1"];
        put?: never;
        post?: never;
        /**
         * Eliminar un rol
         * @description Eliminación lógica de un rol que no es de sistema y no tiene usuarios asignados; su código se puede volver a usar.
         */
        delete: operations["RolesController_remove_v1"];
        options?: never;
        head?: never;
        /**
         * Actualizar un rol
         * @description Los cambios se aplican a las sesiones activas en su próxima petición. Los roles de sistema no se pueden desactivar y ADMINISTRADOR siempre tiene todos los permisos.
         */
        patch: operations["RolesController_update_v1"];
        trace?: never;
    };
    "/api/v1/parameters/groups": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Grupos de paramétricas
         * @description Grupos existentes, incluidos los que solo tienen opciones inactivas, para cualquier usuario con sesión.
         */
        get: operations["ParametersController_findGroups_v1"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/parameters/groups/{group}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Opciones activas de un grupo
         * @description Paramétricas activas de un grupo, para cualquier usuario con sesión; por ejemplo, las opciones de un selector.
         */
        get: operations["ParametersController_findActiveByGroup_v1"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/parameters": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Listar paramétricas
         * @description Listado paginado que incluye las inactivas.
         */
        get: operations["ParametersController_findAll_v1"];
        put?: never;
        /**
         * Crear una paramétrica
         * @description El grupo y el código no cambian después de crearla.
         */
        post: operations["ParametersController_create_v1"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/parameters/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        /**
         * Actualizar una paramétrica
         * @description Las paramétricas no se eliminan: se retiran con `isActive: false`.
         */
        patch: operations["ParametersController_update_v1"];
        trace?: never;
    };
    "/api/v1/document-templates": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Listar plantillas de documentos
         * @description Listado paginado con la última versión.
         */
        get: operations["DocumentTemplatesController_findAll_v1"];
        put?: never;
        /**
         * Crear una plantilla de documento
         * @description Crea la plantilla sin versiones; la primera versión se publica con `baseVersion: 0`.
         */
        post: operations["DocumentTemplatesController_create_v1"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/document-templates/previews": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Vista previa de un borrador
         * @description Genera el PDF de una plantilla sin publicarla. No guarda la plantilla, los datos ni el documento.
         */
        post: operations["DocumentTemplatesController_preview_v1"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/document-templates/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Obtener una plantilla
         * @description Incluye la lista de versiones publicadas.
         */
        get: operations["DocumentTemplatesController_findOne_v1"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        /**
         * Actualizar una plantilla
         * @description Cambia el nombre, la descripción o el estado. `isActive: false` archiva la plantilla: no admite versiones nuevas, pero las publicadas siguen generando documentos. El código y las versiones no cambian.
         */
        patch: operations["DocumentTemplatesController_update_v1"];
        trace?: never;
    };
    "/api/v1/document-templates/{id}/versions/{version}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Obtener una versión
         * @description Definición del documento, con una plantilla pdfme por sección, y datos de prueba de la versión.
         */
        get: operations["DocumentTemplatesController_findVersion_v1"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/document-templates/{id}/versions/{version}/thumbnail": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Obtener la miniatura de una versión
         * @description Primera página de la versión generada con sus datos de prueba, como PNG de hasta 480 px por lado y sin marca de agua.
         */
        get: operations["DocumentTemplatesController_thumbnail_v1"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/document-templates/{id}/versions": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Publicar una versión
         * @description Publica `baseVersion + 1` después de generar el documento con los datos de prueba. Las versiones son inmutables.
         */
        post: operations["DocumentTemplatesController_publish_v1"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/document-templates/{id}/versions/{version}/pdf": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Generar con una versión publicada
         * @description Genera el PDF de prueba de una versión con los datos indicados.
         */
        post: operations["DocumentTemplatesController_renderVersion_v1"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/users/me/preferences": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Consultar las preferencias
         * @description Preferencias de interfaz de la cuenta autenticada, como el tema y las etiquetas del menú.
         */
        get: operations["PreferencesController_get_v1"];
        /**
         * Reemplazar las preferencias
         * @description Guarda el documento completo de preferencias. Su contenido lo define el frontend.
         */
        put: operations["PreferencesController_replace_v1"];
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/timestamp/plans/available": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Planes disponibles
         * @description Planes activos, para cualquier usuario con sesión.
         */
        get: operations["TimestampController_findAvailablePlans_v1"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/timestamp/plans": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Listar planes
         * @description Listado paginado que incluye los inactivos.
         */
        get: operations["TimestampController_findPlans_v1"];
        put?: never;
        /** Crear un plan */
        post: operations["TimestampController_createPlan_v1"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/timestamp/plans/{id}": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        /**
         * Actualizar un plan
         * @description Los planes no se eliminan: se retiran con `isActive: false`.
         */
        patch: operations["TimestampController_updatePlan_v1"];
        trace?: never;
    };
    "/api/v1/timestamp/subscriptions/me": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Mis suscripciones
         * @description Suscripciones del usuario autenticado, la más reciente primero.
         */
        get: operations["TimestampController_findMine_v1"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/timestamp/subscriptions": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /** Listar suscripciones */
        get: operations["TimestampController_findAll_v1"];
        put?: never;
        /**
         * Solicitar una suscripción
         * @description Genera el contrato de adhesión; la suscripción se activa al registrar el contrato firmado.
         */
        post: operations["TimestampController_request_v1"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/timestamp/subscriptions/{id}/contract": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Contrato de adhesión
         * @description El firmado si ya se registró; si no, el que se debe firmar.
         */
        get: operations["TimestampController_contract_v1"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/timestamp/subscriptions/{id}/signature": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Registrar el contrato firmado
         * @description Valida la firma digital del titular sobre el contrato generado, activa la suscripción y devuelve la credencial una sola vez.
         */
        post: operations["TimestampController_sign_v1"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/timestamp/subscriptions/{id}/api-key": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Renovar la credencial
         * @description La anterior deja de funcionar de inmediato.
         */
        post: operations["TimestampController_rotateApiKey_v1"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/timestamp/subscriptions/{id}/cancel": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Cancelar una suscripción
         * @description Del titular, o cualquiera con `timestamp:manage`.
         */
        post: operations["TimestampController_cancel_v1"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/api/v1/timestamp/subscriptions/{id}/status": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        /** Suspender o reactivar una suscripción */
        patch: operations["TimestampController_changeStatus_v1"];
        trace?: never;
    };
    "/api/v1/timestamp/tsa": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put?: never;
        /**
         * Sellar (RFC 3161)
         * @description Recibe un `TimeStampReq` DER y devuelve el `TimeStampResp` DER de la TSU. Autentica con la credencial de la suscripción; las cuotas del plan se aplican aquí.
         */
        post: operations["TsaController_stamp_v1"];
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/health/live": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Sonda de vida
         * @description Responde mientras el proceso está en ejecución; no revisa dependencias.
         */
        get: operations["HealthController_live"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    "/health/ready": {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        /**
         * Sonda de disponibilidad
         * @description Responde si la aplicación puede atender tráfico: la base de datos responde.
         */
        get: operations["HealthController_ready"];
        put?: never;
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
}
export type webhooks = Record<string, never>;
export interface components {
    schemas: {
        ApiErrorResponseDto: {
            /**
             * Código HTTP
             * @example 409
             */
            statusCode: number;
            /**
             * Error
             * @description Nombre del estado HTTP
             * @example Conflict
             */
            error: string;
            /**
             * Mensaje
             * @description Mensaje en español. En los errores de validación es un arreglo con un mensaje por regla incumplida.
             * @example Debe existir al menos un administrador activo
             */
            message: string | string[];
            /**
             * Ruta
             * @description Ruta de la petición
             * @example /api/v1/users/0f9a…
             */
            path: string;
            /**
             * Fecha
             * Format: date-time
             * @description Fecha y hora del error (ISO 8601)
             */
            timestamp: string;
            /**
             * Id de la petición
             * @description Identificador para buscar la petición en los logs; es el mismo de la cabecera `x-request-id`
             */
            requestId?: string;
        };
        AuditActorDto: {
            /**
             * Id
             * Format: uuid
             */
            id: string;
            /**
             * Correo electrónico
             * @example nombre@agetic.gob.bo
             */
            email: string;
            /**
             * Nombres
             * @example Juan Carlos
             */
            givenNames: string | null;
            /**
             * Primer apellido
             * @example Pérez
             */
            firstSurname: string | null;
        };
        AuditEventDto: {
            /**
             * Id
             * Format: uuid
             */
            id: string;
            /**
             * Fecha
             * Format: date-time
             * @description Fecha y hora del evento (ISO 8601)
             */
            occurredAt: string;
            /**
             * Acción
             * @description Qué ocurrió, como `user.created` o `auth.login_failed`
             * @example user.roles_changed
             */
            action: string;
            /**
             * Id del actor
             * Format: uuid
             * @description Usuario que realizó la acción; `null` si no había sesión
             */
            actorId: string | null;
            /**
             * Actor
             * @description Datos del usuario que realizó la acción, aunque su cuenta se haya eliminado
             */
            actor: components["schemas"]["AuditActorDto"] | null;
            /**
             * Tipo de entidad
             * @description Tipo de registro afectado
             * @example user
             */
            entityType: string | null;
            /**
             * Entidad
             * @description Id del registro afectado
             */
            entityId: string | null;
            /**
             * Id de la petición
             * @description Permite ubicar la petición en los logs
             */
            requestId: string | null;
            /**
             * IP
             * @description Dirección IP del cliente
             */
            ip: string | null;
            /**
             * Navegador
             * @description User-Agent del cliente
             */
            userAgent: string | null;
            /**
             * Detalle
             * @description Datos propios de la acción, como los nombres de los campos modificados (sin sus valores) o los roles asignados
             */
            metadata: {
                [key: string]: unknown;
            } | null;
        };
        PaginationMetaDto: {
            /**
             * Página
             * @description Página devuelta, desde 1
             * @example 1
             */
            page: number;
            /**
             * Tamaño de página
             * @description Registros por página
             * @example 10
             */
            limit: number;
            /**
             * Total
             * @description Registros que cumplen los filtros
             * @example 42
             */
            total: number;
            /**
             * Páginas
             * @description Cantidad de páginas
             * @example 5
             */
            pageCount: number;
        };
        AuditEventsListResponseDto: {
            /** Eventos */
            items: components["schemas"]["AuditEventDto"][];
            /** Paginación */
            meta: components["schemas"]["PaginationMetaDto"];
            /** Siguiente cursor */
            nextCursor: string | null;
        };
        ActivityEventDto: {
            /**
             * Id
             * Format: uuid
             */
            id: string;
            /**
             * Fecha
             * Format: date-time
             * @description Fecha y hora del evento (ISO 8601)
             */
            occurredAt: string;
            /**
             * Acción
             * @description Qué ocurrió, como `user.created` o `auth.login_failed`
             * @example user.roles_changed
             */
            action: string;
            /**
             * Actor
             * @description Datos del usuario que realizó la acción, aunque su cuenta se haya eliminado
             */
            actor: components["schemas"]["AuditActorDto"] | null;
            /**
             * Tipo de entidad
             * @description Tipo de registro afectado
             * @example user
             */
            entityType: string | null;
            /**
             * Entidad
             * @description Id del registro afectado
             */
            entityId: string | null;
            /**
             * Detalle
             * @description Datos propios de la acción, como los nombres de los campos modificados (sin sus valores) o los roles asignados
             */
            metadata: {
                [key: string]: unknown;
            } | null;
            /**
             * Usuario afectado
             * @description Datos de la cuenta afectada cuando el registro es un usuario, aunque se haya eliminado
             */
            target: components["schemas"]["AuditActorDto"] | null;
            /**
             * IP
             * @description Dirección IP del cliente; solo en las acciones propias y en las que ocurrieron sin sesión
             */
            ip: string | null;
            /**
             * Navegador
             * @description User-Agent del cliente; solo en las acciones propias y en las que ocurrieron sin sesión
             */
            userAgent: string | null;
        };
        ActivityListResponseDto: {
            /** Eventos */
            items: components["schemas"]["ActivityEventDto"][];
            /** Paginación */
            meta: components["schemas"]["PaginationMetaDto"];
        };
        RegisterDto: {
            /**
             * Correo electrónico
             * Format: email
             * @description Único entre las cuentas; se guarda en minúsculas
             * @example nombre@agetic.gob.bo
             */
            email: string;
            /**
             * Contraseña
             * @description Al menos 8 caracteres, con mayúscula, minúscula, número y símbolo
             * @example Admin123!
             */
            password: string;
            /**
             * Nombres
             * @example Juan Carlos
             */
            givenNames?: string;
            /**
             * Primer apellido
             * @example Pérez
             */
            firstSurname?: string;
            /**
             * Segundo apellido
             * @example Mamani
             */
            secondSurname?: string;
        };
        RoleSummaryDto: {
            /**
             * Id
             * Format: uuid
             */
            id: string;
            /**
             * Código
             * @example ADMINISTRADOR
             */
            code: string;
            /**
             * Nombre
             * @example Administrador
             */
            name: string;
        };
        UserResponseDto: {
            /**
             * Id
             * Format: uuid
             */
            id: string;
            /**
             * Correo electrónico
             * @example nombre@agetic.gob.bo
             */
            email: string;
            /**
             * Nombres
             * @example Juan Carlos
             */
            givenNames: string | null;
            /**
             * Primer apellido
             * @example Pérez
             */
            firstSurname: string | null;
            /**
             * Segundo apellido
             * @example Mamani
             */
            secondSurname: string | null;
            /**
             * Tipo de documento
             * @example CI
             */
            documentType: string | null;
            /**
             * Número de documento
             * @example 1234567-1A
             */
            documentNumber: string | null;
            /**
             * Fecha de nacimiento
             * Format: date
             * @description Fecha en formato AAAA-MM-DD
             * @example 1990-02-01
             */
            birthDate: string | null;
            /**
             * Teléfono
             * @example 70000000
             */
            phone: string | null;
            /**
             * Género
             * @enum {string|null}
             */
            gender: "FEMENINO" | "MASCULINO" | "OTRO" | null;
            /**
             * Vinculada a Ciudadanía Digital
             * @description Los datos personales se sincronizan desde Ciudadanía Digital y no se editan
             */
            ciudadaniaLinked: boolean;
            /**
             * Tiene contraseña
             * @description La cuenta puede ingresar con contraseña local
             */
            hasPassword: boolean;
            /**
             * Tiene foto
             * @description La cuenta tiene foto de perfil
             */
            hasPhoto: boolean;
            /**
             * Foto actualizada
             * Format: date-time
             * @description Fecha de la última foto; sirve para invalidar la caché de su URL
             */
            photoUpdatedAt: string | null;
            /**
             * Tiene portada
             * @description La cuenta tiene imagen de portada en su perfil
             */
            hasCover: boolean;
            /**
             * Portada actualizada
             * Format: date-time
             * @description Fecha de la última portada; sirve para invalidar la caché de su URL
             */
            coverUpdatedAt: string | null;
            /**
             * Activo
             * @description Una cuenta inactiva no puede iniciar sesión
             */
            isActive: boolean;
            /**
             * Bloqueada hasta
             * Format: date-time
             * @description Presente mientras la cuenta está bloqueada por intentos fallidos
             */
            lockedUntil: string | null;
            /**
             * Roles
             * @description Roles activos asignados al usuario, el primero es el inicial
             */
            roles: components["schemas"]["RoleSummaryDto"][];
            /**
             * Creado
             * Format: date-time
             * @description Fecha y hora de creación (ISO 8601)
             */
            createdAt: string;
            /**
             * Actualizado
             * Format: date-time
             * @description Fecha y hora de la última modificación (ISO 8601)
             */
            updatedAt: string;
        };
        AuthTokensDto: {
            /**
             * Access token
             * @description JWT para la cabecera `Authorization: Bearer`
             */
            accessToken: string;
            /**
             * Refresh token
             * @description JWT para renovar la sesión; sirve una sola vez
             */
            refreshToken: string;
            /**
             * Vigencia del access token
             * @description Duración, por ejemplo `15m`
             * @example 15m
             */
            accessTokenExpiresIn: string;
            /**
             * Vigencia del refresh token
             * @description Duración, por ejemplo `7d`
             * @example 7d
             */
            refreshTokenExpiresIn: string;
        };
        AuthResponseDto: {
            /**
             * Usuario
             * @description Cuenta autenticada
             */
            user: components["schemas"]["UserResponseDto"];
            /**
             * Rol activo
             * @description Rol con el que opera la sesión
             */
            activeRole: components["schemas"]["RoleSummaryDto"];
            /**
             * Permisos
             * @description Permisos del rol activo
             */
            permissions: ("users:read" | "users:manage" | "roles:read" | "roles:manage" | "parameters:manage" | "audit:read" | "document-templates:manage" | "timestamp:manage")[];
            /**
             * Tokens
             * @description Par de tokens de la sesión
             */
            tokens: components["schemas"]["AuthTokensDto"];
        };
        LoginDto: {
            /**
             * Correo electrónico
             * Format: email
             * @example nombre@agetic.gob.bo
             */
            email: string;
            /**
             * Contraseña
             * @example Admin123!
             */
            password: string;
        };
        RefreshTokenDto: {
            /**
             * Refresh token
             * @description Refresh token vigente de la sesión
             */
            refreshToken: string;
        };
        SwitchRoleDto: {
            /**
             * Refresh token
             * @description Refresh token vigente de la sesión
             */
            refreshToken: string;
            /**
             * Rol
             * Format: uuid
             * @description Uno de los roles activos asignados al usuario
             */
            roleId: string;
        };
        LogoutDto: {
            /**
             * Refresh token
             * @description Refresh token de la sesión que se cierra
             */
            refreshToken: string;
        };
        LogoutResponseDto: {
            /**
             * Completado
             * @description `true` cuando la sesión se cerró
             * @example true
             */
            success: boolean;
            /**
             * Cierre en Ciudadanía Digital
             * @description Presente si la sesión se abrió con Ciudadanía Digital: redirigir el navegador a esta URL cierra también la sesión del proveedor
             */
            endSessionUrl?: string;
        };
        ActionResponseDto: {
            /**
             * Completado
             * @description `true` cuando la operación se completó
             * @example true
             */
            success: boolean;
        };
        SessionDto: {
            /**
             * Usuario
             * @description Cuenta autenticada
             */
            user: components["schemas"]["UserResponseDto"];
            /**
             * Rol activo
             * @description Rol con el que opera la sesión
             */
            activeRole: components["schemas"]["RoleSummaryDto"];
            /**
             * Permisos
             * @description Permisos del rol activo
             */
            permissions: ("users:read" | "users:manage" | "roles:read" | "roles:manage" | "parameters:manage" | "audit:read" | "document-templates:manage" | "timestamp:manage")[];
        };
        ChangePasswordDto: {
            /**
             * Contraseña actual
             * @example Admin123!
             */
            currentPassword: string;
            /**
             * Contraseña nueva
             * @description Distinta de la actual; al menos 8 caracteres, con mayúscula, minúscula, número y símbolo
             * @example NewPassword123!
             */
            newPassword: string;
        };
        UsersListResponseDto: {
            /** Usuarios */
            items: components["schemas"]["UserResponseDto"][];
            /** Paginación */
            meta: components["schemas"]["PaginationMetaDto"];
        };
        CreateUserDto: {
            /**
             * Nombres
             * @example Juan Carlos
             */
            givenNames?: string | null;
            /**
             * Primer apellido
             * @example Pérez
             */
            firstSurname?: string | null;
            /**
             * Segundo apellido
             * @example Mamani
             */
            secondSurname?: string | null;
            /**
             * Tipo de documento
             * @description Código de la paramétrica DOCUMENT_TYPE; se envía junto con `documentNumber`
             * @example CI
             */
            documentType?: string;
            /**
             * Número de documento
             * @description Número con complemento opcional (1234567 o 1234567-1A); único entre los usuarios
             * @example 1234567-1A
             */
            documentNumber?: string;
            /**
             * Fecha de nacimiento
             * Format: date
             * @description Fecha en formato AAAA-MM-DD
             * @example 1990-02-01
             */
            birthDate?: string | null;
            /**
             * Teléfono
             * @example 70000000
             */
            phone?: string | null;
            /**
             * Género
             * @enum {string|null}
             */
            gender?: "FEMENINO" | "MASCULINO" | "OTRO" | null;
            /**
             * Correo electrónico
             * Format: email
             * @description Único entre los usuarios; se guarda en minúsculas
             * @example nombre@agetic.gob.bo
             */
            email: string;
            /**
             * Roles
             * @description Roles activos que se asignan; el primero es el rol con el que inicia la sesión
             */
            roleIds: string[];
            /**
             * Contraseña
             * @description Omitirla para cuentas que ingresan solo con Ciudadanía Digital. Al menos 8 caracteres, con mayúscula, minúscula, número y símbolo
             */
            password?: string;
        };
        UpdateUserDto: {
            /**
             * Nombres
             * @example Juan Carlos
             */
            givenNames?: string | null;
            /**
             * Primer apellido
             * @example Pérez
             */
            firstSurname?: string | null;
            /**
             * Segundo apellido
             * @example Mamani
             */
            secondSurname?: string | null;
            /**
             * Tipo de documento
             * @description Código de la paramétrica DOCUMENT_TYPE; se envía junto con `documentNumber`
             * @example CI
             */
            documentType?: string;
            /**
             * Número de documento
             * @description Número con complemento opcional (1234567 o 1234567-1A); único entre los usuarios
             * @example 1234567-1A
             */
            documentNumber?: string;
            /**
             * Fecha de nacimiento
             * Format: date
             * @description Fecha en formato AAAA-MM-DD
             * @example 1990-02-01
             */
            birthDate?: string | null;
            /**
             * Teléfono
             * @example 70000000
             */
            phone?: string | null;
            /**
             * Género
             * @enum {string|null}
             */
            gender?: "FEMENINO" | "MASCULINO" | "OTRO" | null;
            /**
             * Correo electrónico
             * Format: email
             * @example nombre@agetic.gob.bo
             */
            email?: string;
            /**
             * Activo
             * @description Requiere `users:manage`. Una cuenta inactiva no puede iniciar sesión
             * @example true
             */
            isActive?: boolean;
            /**
             * Roles
             * @description Reemplazan a los asignados en la misma transacción que los datos; requiere `users:manage`
             */
            roleIds?: string[];
        };
        SetUserRolesDto: {
            /**
             * Roles
             * @description Reemplazan a los asignados, en el mismo orden; el primero es el rol con el que inicia la sesión
             */
            roleIds: string[];
        };
        PermissionDto: {
            /**
             * Código
             * @example users:read
             */
            code: string;
            /**
             * Descripción
             * @example Consultar usuarios
             */
            description: string;
        };
        RoleResponseDto: {
            /**
             * Id
             * Format: uuid
             */
            id: string;
            /**
             * Código
             * @example TECNICO
             */
            code: string;
            /**
             * Nombre
             * @example Técnico
             */
            name: string;
            /** Descripción */
            description: string | null;
            /**
             * De sistema
             * @description Lo crea la migración inicial; no se elimina ni se desactiva
             */
            isSystem: boolean;
            /** Activo */
            isActive: boolean;
            /**
             * Permisos
             * @description ADMINISTRADOR tiene siempre todos los permisos
             */
            permissions: ("users:read" | "users:manage" | "roles:read" | "roles:manage" | "parameters:manage" | "audit:read" | "document-templates:manage" | "timestamp:manage")[];
            /**
             * Usuarios
             * @description Usuarios que tienen asignado el rol
             */
            userCount: number;
            /**
             * Creado
             * Format: date-time
             * @description Fecha y hora de creación (ISO 8601)
             */
            createdAt: string;
            /**
             * Actualizado
             * Format: date-time
             * @description Fecha y hora de la última modificación (ISO 8601)
             */
            updatedAt: string;
        };
        CreateRoleDto: {
            /**
             * Código
             * @description En mayúsculas; el frontend lo usa para identificar el rol y no cambia después de crearlo
             * @example TECNICO
             */
            code: string;
            /**
             * Nombre
             * @example Técnico
             */
            name: string;
            /**
             * Descripción
             * @example Gestiona paramétricas
             */
            description?: string;
            /**
             * Permisos
             * @description Permisos del catálogo que otorga el rol
             */
            permissions: ("users:read" | "users:manage" | "roles:read" | "roles:manage" | "parameters:manage" | "audit:read" | "document-templates:manage" | "timestamp:manage")[];
        };
        UpdateRoleDto: {
            /**
             * Nombre
             * @example Técnico
             */
            name?: string;
            /** Descripción */
            description?: string | null;
            /**
             * Activo
             * @description Los roles de sistema no se pueden desactivar
             */
            isActive?: boolean;
            /**
             * Permisos
             * @description Reemplazan a los del rol
             */
            permissions?: ("users:read" | "users:manage" | "roles:read" | "roles:manage" | "parameters:manage" | "audit:read" | "document-templates:manage" | "timestamp:manage")[];
        };
        ParameterGroupResponseDto: {
            /**
             * Grupo
             * @example DOCUMENT_TYPE
             */
            group: string;
        };
        ParameterResponseDto: {
            /**
             * Id
             * Format: uuid
             */
            id: string;
            /**
             * Grupo
             * @example DOCUMENT_TYPE
             */
            group: string;
            /**
             * Código
             * @example CI
             */
            code: string;
            /**
             * Nombre
             * @example Cédula de identidad
             */
            name: string;
            /** Descripción */
            description: string | null;
            /** Orden */
            sortOrder: number;
            /** Activo */
            isActive: boolean;
            /**
             * Creado
             * Format: date-time
             * @description Fecha y hora de creación (ISO 8601)
             */
            createdAt: string;
            /**
             * Actualizado
             * Format: date-time
             * @description Fecha y hora de la última modificación (ISO 8601)
             */
            updatedAt: string;
        };
        ParametersListResponseDto: {
            /** Paramétricas */
            items: components["schemas"]["ParameterResponseDto"][];
            /** Paginación */
            meta: components["schemas"]["PaginationMetaDto"];
        };
        CreateParameterDto: {
            /**
             * Grupo
             * @description Código del grupo en mayúsculas; no cambia después del alta
             * @example DOCUMENT_TYPE
             */
            group: string;
            /**
             * Código
             * @description Único dentro del grupo; no cambia después del alta
             * @example CI
             */
            code: string;
            /**
             * Nombre
             * @example Cédula de identidad
             */
            name: string;
            /** Descripción */
            description?: string;
            /**
             * Orden
             * @description Posición dentro del grupo; menor primero
             * @default 0
             */
            sortOrder: number;
        };
        UpdateParameterDto: {
            /**
             * Nombre
             * @example Cédula de identidad
             */
            name?: string;
            /** Descripción */
            description?: string | null;
            /**
             * Orden
             * @description Posición dentro del grupo; menor primero
             */
            sortOrder?: number;
            /**
             * Activo
             * @description Una paramétrica inactiva no aparece en las opciones de su grupo
             */
            isActive?: boolean;
        };
        DocumentTemplateResponseDto: {
            /**
             * Id
             * Format: uuid
             */
            id: string;
            /**
             * Código
             * @example constancia-participacion
             */
            code: string;
            /**
             * Nombre
             * @example Constancia de participación
             */
            name: string;
            /** Descripción */
            description: string | null;
            /**
             * Última versión
             * @description 0 mientras no hay versiones publicadas
             */
            latestVersion: number;
            /**
             * Activa
             * @description Una plantilla archivada no admite versiones nuevas; las publicadas siguen generando documentos
             */
            isActive: boolean;
            /**
             * Creada
             * Format: date-time
             * @description Fecha y hora de creación (ISO 8601)
             */
            createdAt: string;
            /**
             * Actualizada
             * Format: date-time
             * @description Fecha y hora de la última publicación o cambio (ISO 8601)
             */
            updatedAt: string;
        };
        DocumentTemplatesListResponseDto: {
            /** Plantillas */
            items: components["schemas"]["DocumentTemplateResponseDto"][];
            /** Paginación */
            meta: components["schemas"]["PaginationMetaDto"];
        };
        CreateDocumentTemplateDto: {
            /**
             * Código
             * @description Identificador estable con el que los módulos generan documentos; no cambia después del alta
             * @example constancia-participacion
             */
            code: string;
            /**
             * Nombre
             * @example Constancia de participación
             */
            name: string;
            /** Descripción */
            description?: string;
        };
        PreviewDocumentTemplateDto: {
            /**
             * Plantilla
             * @description Definición del documento de hasta 2 MiB: `sections` contiene, en orden, una plantilla pdfme por sección con su página en blanco (`basePdf` con `width`, `height` y `padding`) y sus `schemas`
             */
            template: {
                [key: string]: unknown;
            };
            /**
             * Datos
             * @description Objeto de hasta 2 MiB
             */
            data: {
                [key: string]: unknown;
            };
            /**
             * Marca de agua
             * @description Estilo de la marca «BORRADOR» que se dibuja en todas las páginas de la vista previa: en diagonal, repetida o en una franja; si se omite, `diagonal`
             * @default diagonal
             * @enum {string}
             */
            watermark: "diagonal" | "tiled" | "band";
        };
        DocumentTemplateVersionSummaryDto: {
            /** Versión */
            version: number;
            /**
             * Publicada
             * Format: date-time
             * @description Fecha y hora de publicación (ISO 8601)
             */
            createdAt: string;
            /**
             * Publicada por
             * Format: uuid
             */
            createdById: string | null;
            /**
             * Autor
             * @description Cuenta que publicó la versión; nulo si se publicó sin sesión, por ejemplo con el importador
             */
            createdBy: components["schemas"]["AuditActorDto"] | null;
        };
        DocumentTemplateDetailResponseDto: {
            /**
             * Id
             * Format: uuid
             */
            id: string;
            /**
             * Código
             * @example constancia-participacion
             */
            code: string;
            /**
             * Nombre
             * @example Constancia de participación
             */
            name: string;
            /** Descripción */
            description: string | null;
            /**
             * Última versión
             * @description 0 mientras no hay versiones publicadas
             */
            latestVersion: number;
            /**
             * Activa
             * @description Una plantilla archivada no admite versiones nuevas; las publicadas siguen generando documentos
             */
            isActive: boolean;
            /**
             * Creada
             * Format: date-time
             * @description Fecha y hora de creación (ISO 8601)
             */
            createdAt: string;
            /**
             * Actualizada
             * Format: date-time
             * @description Fecha y hora de la última publicación o cambio (ISO 8601)
             */
            updatedAt: string;
            /**
             * Versiones
             * @description De la más reciente a la más antigua
             */
            versions: components["schemas"]["DocumentTemplateVersionSummaryDto"][];
        };
        UpdateDocumentTemplateDto: {
            /**
             * Nombre
             * @example Constancia de participación
             */
            name?: string;
            /** Descripción */
            description?: string | null;
            /**
             * Activa
             * @description false archiva la plantilla: no admite versiones nuevas, pero sigue generando documentos
             */
            isActive?: boolean;
        };
        DocumentTemplateVersionResponseDto: {
            /**
             * Id de la plantilla
             * Format: uuid
             */
            templateId: string;
            /** Versión */
            version: number;
            /**
             * Plantilla
             * @description Definición del documento: `sections` contiene, en orden, una plantilla pdfme por sección
             */
            template: {
                [key: string]: unknown;
            };
            /**
             * Datos de prueba
             * @description Datos con los que se validó la versión
             */
            sampleData: {
                [key: string]: unknown;
            };
            /**
             * Publicada
             * Format: date-time
             * @description Fecha y hora de publicación (ISO 8601)
             */
            createdAt: string;
            /**
             * Publicada por
             * Format: uuid
             */
            createdById: string | null;
        };
        PublishDocumentTemplateVersionDto: {
            /**
             * Versión base
             * @description Última versión publicada sobre la que se editó; 0 para la primera versión
             */
            baseVersion: number;
            /**
             * Plantilla
             * @description Definición del documento de hasta 2 MiB: `sections` contiene, en orden, una plantilla pdfme por sección con su página en blanco (`basePdf` con `width`, `height` y `padding`) y sus `schemas`
             */
            template: {
                [key: string]: unknown;
            };
            /**
             * Datos de prueba
             * @description Objeto de hasta 2 MiB que cumple el contrato de la plantilla; la publicación genera el documento con él
             */
            sampleData: {
                [key: string]: unknown;
            };
        };
        PublishedDocumentTemplateVersionDto: {
            /**
             * Id de la plantilla
             * Format: uuid
             */
            templateId: string;
            /** Versión */
            version: number;
            /**
             * Publicada
             * Format: date-time
             * @description Fecha y hora de publicación (ISO 8601)
             */
            createdAt: string;
        };
        RenderDocumentTemplateVersionDto: {
            /**
             * Datos
             * @description Objeto de hasta 2 MiB
             */
            data: {
                [key: string]: unknown;
            };
        };
        PreferencesResponseDto: {
            /**
             * Preferencias
             * @description Objeto vacío hasta que la cuenta guarda sus preferencias
             */
            data: {
                [key: string]: unknown;
            };
            /**
             * Actualizadas
             * Format: date-time
             * @description `null` hasta que la cuenta guarda sus preferencias
             */
            updatedAt: string | null;
        };
        UpdatePreferencesDto: {
            /**
             * Preferencias
             * @description Objeto de hasta 16 KB; su estructura la define el frontend
             */
            data: {
                [key: string]: unknown;
            };
        };
        TimestampPlanResponseDto: {
            /**
             * Id
             * Format: uuid
             */
            id: string;
            /** Código */
            code: string;
            /** Nombre */
            name: string;
            /** Descripción */
            description: string | null;
            /**
             * Cuota mensual
             * @description 0 = sin tope
             */
            monthlyQuota: number;
            /**
             * Solicitudes por minuto
             * @description 0 = sin tope
             */
            ratePerMinute: number;
            /** Duración en meses */
            durationMonths: number;
            /** Activo */
            isActive: boolean;
        };
        TimestampPlansListResponseDto: {
            /** Planes */
            items: components["schemas"]["TimestampPlanResponseDto"][];
            /** Paginación */
            meta: components["schemas"]["PaginationMetaDto"];
        };
        CreateTimestampPlanDto: {
            /**
             * Código
             * @description Único; no cambia después del alta
             * @example BASICO
             */
            code: string;
            /**
             * Nombre
             * @example Plan básico
             */
            name: string;
            /** Descripción */
            description?: string;
            /**
             * Cuota mensual
             * @description Sellos concedidos por mes; 0 = sin tope
             * @example 1000
             */
            monthlyQuota: number;
            /**
             * Solicitudes por minuto
             * @description 0 = sin tope
             * @example 30
             */
            ratePerMinute: number;
            /**
             * Duración en meses
             * @example 12
             */
            durationMonths: number;
        };
        UpdateTimestampPlanDto: {
            /** Nombre */
            name?: string;
            /** Descripción */
            description?: string | null;
            /**
             * Cuota mensual
             * @description Aplica también a las suscripciones vigentes
             */
            monthlyQuota?: number;
            /** Solicitudes por minuto */
            ratePerMinute?: number;
            /**
             * Activo
             * @description Un plan inactivo no admite suscripciones nuevas
             */
            isActive?: boolean;
        };
        TimestampSubscriptionResponseDto: {
            /**
             * Id
             * Format: uuid
             */
            id: string;
            /**
             * Titular
             * Format: uuid
             */
            userId: string;
            /** Correo del titular */
            userEmail: string;
            /** Plan */
            plan: components["schemas"]["TimestampPlanResponseDto"];
            /**
             * Estado
             * @enum {string}
             */
            status: "PENDIENTE_FIRMA" | "ACTIVA" | "SUSPENDIDA" | "CANCELADA";
            /**
             * Firmado
             * Format: date-time
             * @description Fecha de registro del contrato firmado
             */
            signedAt: string | null;
            /**
             * Inicio
             * Format: date-time
             */
            startsAt: string | null;
            /**
             * Fin
             * Format: date-time
             */
            endsAt: string | null;
            /**
             * Inicio de la credencial
             * @description Solo para identificarla
             */
            apiKeyPrefix: string | null;
            /**
             * Sellos del mes
             * @description Sellos concedidos en el mes calendario actual
             */
            usedThisMonth: number;
            /**
             * Creado
             * Format: date-time
             */
            createdAt: string;
        };
        TimestampSubscriptionsListResponseDto: {
            /** Suscripciones */
            items: components["schemas"]["TimestampSubscriptionResponseDto"][];
            /** Paginación */
            meta: components["schemas"]["PaginationMetaDto"];
        };
        CreateTimestampSubscriptionDto: {
            /**
             * Plan
             * Format: uuid
             */
            planId: string;
        };
        SignTimestampContractDto: {
            /**
             * Contrato firmado
             * Format: base64
             * @description PDF devuelto por Jacobitus, en Base64
             */
            pdfBase64: string;
        };
        TimestampApiKeyResponseDto: {
            /** Suscripción */
            subscription: components["schemas"]["TimestampSubscriptionResponseDto"];
            /**
             * Credencial
             * @description Se muestra una sola vez; se configura en Jacobitus como credencial de la TSA
             */
            apiKey: string;
        };
        ChangeTimestampSubscriptionStatusDto: {
            /**
             * Estado
             * @enum {string}
             */
            status: "ACTIVA" | "SUSPENDIDA";
        };
        HealthLiveDto: {
            /**
             * Estado
             * @example ok
             */
            status: string;
        };
        ApplicationStatusDto: {
            /**
             * Estado
             * @example up
             * @enum {string}
             */
            status: "up" | "down";
            /**
             * Nombre
             * @example NBase
             */
            name: string;
        };
        ComponentStatusDto: {
            /**
             * Estado
             * @example up
             * @enum {string}
             */
            status: "up" | "down";
        };
        HealthReadyDto: {
            /**
             * Estado general
             * @example ok
             * @enum {string}
             */
            status: "ok" | "error";
            /** Aplicación */
            application: components["schemas"]["ApplicationStatusDto"];
            /** Base de datos */
            database: components["schemas"]["ComponentStatusDto"];
            /**
             * Fecha de la verificación
             * Format: date-time
             * @description Fecha y hora de la verificación (ISO 8601)
             */
            timestamp: string;
        };
    };
    responses: never;
    parameters: never;
    requestBodies: never;
    headers: never;
    pathItems: never;
}
export type $defs = Record<string, never>;
export interface operations {
    AuditController_findAll_v1: {
        parameters: {
            query?: {
                /** @description Número de página, desde 1 */
                page?: number;
                /** @description Registros por página, hasta 100 */
                limit?: number;
                /** @description Usar `cursor` para recorrer el historial de forma continua */
                pagination?: "cursor";
                /** @description Posición devuelta en `nextCursor` por la página anterior */
                cursor?: string;
                /** @description Acción exacta o prefijo terminado en punto, por ejemplo `user.` */
                action?: string;
                /** @description Id del usuario que realizó la acción */
                actorId?: string;
                /** @description Tipo de registro afectado, por ejemplo `user` o `role` */
                entityType?: string;
                /** @description Id del registro afectado */
                entityId?: string;
                /** @description Eventos ocurridos desde esta fecha, inclusive */
                from?: string;
                /** @description Eventos ocurridos hasta esta fecha, inclusive */
                to?: string;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Página de eventos */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["AuditEventsListResponseDto"];
                };
            };
            /** @description Datos inválidos: `message` lista cada regla incumplida */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description Sin sesión: falta el token de acceso, es inválido o expiró */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description El rol activo no tiene el permiso `audit:read` */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
        };
    };
    ActivityController_findMine_v1: {
        parameters: {
            query?: {
                /** @description Número de página, desde 1 */
                page?: number;
                /** @description Registros por página, hasta 100 */
                limit?: number;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Página de actividad */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ActivityListResponseDto"];
                };
            };
            /** @description Datos inválidos: `message` lista cada regla incumplida */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description Sin sesión: falta el token de acceso, es inválido o expiró */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
        };
    };
    AuthController_register_v1: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["RegisterDto"];
            };
        };
        responses: {
            /** @description Cuenta creada y sesión abierta */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["AuthResponseDto"];
                };
            };
            /** @description Datos inválidos: `message` lista cada regla incumplida */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description El correo electrónico ya está registrado */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description Se superó el límite estricto de intentos de este endpoint (`AUTH_THROTTLE_LIMIT`) */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
        };
    };
    AuthController_login_v1: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["LoginDto"];
            };
        };
        responses: {
            /** @description Sesión abierta */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["AuthResponseDto"];
                };
            };
            /** @description Datos inválidos: `message` lista cada regla incumplida */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description Correo electrónico o contraseña incorrectos */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description La cuenta está inactiva o no tiene roles activos */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description Cuenta bloqueada temporalmente por intentos fallidos */
            423: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description Se superó el límite estricto de intentos de este endpoint (`AUTH_THROTTLE_LIMIT`) */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
        };
    };
    AuthController_refresh_v1: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["RefreshTokenDto"];
            };
        };
        responses: {
            /** @description Sesión renovada */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["AuthResponseDto"];
                };
            };
            /** @description Datos inválidos: `message` lista cada regla incumplida */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description El refresh token es inválido, expiró o fue revocado */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description Se superó el límite estricto de intentos de este endpoint (`AUTH_THROTTLE_LIMIT`) */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
        };
    };
    AuthController_switchRole_v1: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["SwitchRoleDto"];
            };
        };
        responses: {
            /** @description Sesión con el rol nuevo */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["AuthResponseDto"];
                };
            };
            /** @description Datos inválidos: `message` lista cada regla incumplida */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description El refresh token es inválido, expiró o fue revocado */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description El rol no está asignado al usuario o está inactivo */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
        };
    };
    AuthController_logout_v1: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["LogoutDto"];
            };
        };
        responses: {
            /** @description Sesión cerrada */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["LogoutResponseDto"];
                };
            };
            /** @description Datos inválidos: `message` lista cada regla incumplida */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description El refresh token es inválido, expiró o fue revocado */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
        };
    };
    AuthController_logoutAll_v1: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Sesiones cerradas */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ActionResponseDto"];
                };
            };
            /** @description Sin sesión: falta el token de acceso, es inválido o expiró */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
        };
    };
    AuthController_me_v1: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Sesión vigente */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["SessionDto"];
                };
            };
            /** @description Sin sesión: falta el token de acceso, es inválido o expiró */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
        };
    };
    CiudadaniaController_login_v1: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Redirección a la página de autorización de Ciudadanía Digital */
            302: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description La integración con Ciudadanía Digital no está configurada */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description Ciudadanía Digital no está disponible */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
        };
    };
    CiudadaniaController_callback_v1: {
        parameters: {
            query?: {
                /** @description Error que informa el proveedor, por ejemplo si la persona cancela */
                error?: unknown;
                /** @description Valor `state` de la transacción iniciada en `/login` */
                state?: unknown;
                /** @description Código de autorización que entrega el proveedor */
                code?: unknown;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Sesión abierta */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["AuthResponseDto"];
                };
            };
            /** @description El intento de ingreso no existe, expiró o ya se usó, o la respuesta del proveedor no es válida */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description La cuenta está inactiva o la persona no está registrada en este sistema */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description El documento de identidad o el correo pertenecen a otra cuenta */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description El proveedor externo respondió con un error */
            502: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description Un servicio requerido no está disponible */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
        };
    };
    UsersController_getMe_v1: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Cuenta autenticada */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["UserResponseDto"];
                };
            };
            /** @description Sin sesión: falta el token de acceso, es inválido o expiró */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
        };
    };
    UsersController_changePassword_v1: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["ChangePasswordDto"];
            };
        };
        responses: {
            /** @description Contraseña cambiada */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ActionResponseDto"];
                };
            };
            /** @description Datos inválidos, la nueva contraseña es igual a la actual o la cuenta ingresa solo con Ciudadanía Digital */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description La contraseña actual es incorrecta o la sesión no es válida */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description Se superó el límite estricto de intentos de este endpoint (`AUTH_THROTTLE_LIMIT`) */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
        };
    };
    UsersController_uploadPhoto_v1: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "multipart/form-data": {
                    /**
                     * Format: binary
                     * @description Imagen JPEG, PNG o WebP de hasta 5 MB
                     */
                    file: string;
                };
            };
        };
        responses: {
            /** @description Cuenta con la foto nueva */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["UserResponseDto"];
                };
            };
            /** @description Falta el archivo, su tipo no está permitido o el análisis de seguridad lo rechaza */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description Sin sesión: falta el token de acceso, es inválido o expiró */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description El archivo supera el tamaño permitido */
            413: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description Un servicio requerido no está disponible */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
        };
    };
    UsersController_removePhoto_v1: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Foto eliminada */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Sin sesión: falta el token de acceso, es inválido o expiró */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
        };
    };
    UsersController_uploadCover_v1: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "multipart/form-data": {
                    /**
                     * Format: binary
                     * @description Imagen JPEG, PNG o WebP de hasta 5 MB
                     */
                    file: string;
                };
            };
        };
        responses: {
            /** @description Cuenta con la portada nueva */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["UserResponseDto"];
                };
            };
            /** @description Falta el archivo, su tipo no está permitido o el análisis de seguridad lo rechaza */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description Sin sesión: falta el token de acceso, es inválido o expiró */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description El archivo supera el tamaño permitido */
            413: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description Un servicio requerido no está disponible */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
        };
    };
    UsersController_removeCover_v1: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Portada eliminada */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Sin sesión: falta el token de acceso, es inválido o expiró */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
        };
    };
    UsersController_findAll_v1: {
        parameters: {
            query?: {
                /** @description Número de página, desde 1 */
                page?: number;
                /** @description Registros por página, hasta 100 */
                limit?: number;
                /** @description Busca por correo, número de documento o una combinación de nombres y apellidos sin distinguir tildes */
                search?: string;
                /** @description Filtra por estado */
                isActive?: boolean;
                /** @description Código de un rol asignado */
                role?: string;
                /** @description Campo por el que se ordena; con el prefijo "-", en orden descendente */
                sort?: "email" | "-email" | "givenNames" | "-givenNames" | "firstSurname" | "-firstSurname" | "documentNumber" | "-documentNumber" | "isActive" | "-isActive" | "createdAt" | "-createdAt";
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Página de usuarios */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["UsersListResponseDto"];
                };
            };
            /** @description Datos inválidos: `message` lista cada regla incumplida */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description Sin sesión: falta el token de acceso, es inválido o expiró */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description El rol activo no tiene el permiso `users:read` */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
        };
    };
    UsersController_create_v1: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["CreateUserDto"];
            };
        };
        responses: {
            /** @description Usuario creado */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["UserResponseDto"];
                };
            };
            /** @description Datos inválidos, documento incompleto o roles inexistentes o inactivos */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description Sin sesión: falta el token de acceso, es inválido o expiró */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description El rol activo no tiene el permiso `users:manage` */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description El correo electrónico o el documento de identidad ya pertenecen a otro usuario */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
        };
    };
    UsersController_findById_v1: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description Id del usuario */
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Usuario */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["UserResponseDto"];
                };
            };
            /** @description Sin sesión: falta el token de acceso, es inválido o expiró */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description Sin `users:read` solo se puede consultar la cuenta propia */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description El recurso no existe o fue eliminado */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
        };
    };
    UsersController_remove_v1: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description Id del usuario */
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Usuario eliminado */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Sin sesión: falta el token de acceso, es inválido o expiró */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description Sin `users:manage` solo se puede eliminar la cuenta propia */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description El recurso no existe o fue eliminado */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description Debe existir al menos un administrador activo */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
        };
    };
    UsersController_update_v1: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description Id del usuario */
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["UpdateUserDto"];
            };
        };
        responses: {
            /** @description Usuario actualizado */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["UserResponseDto"];
                };
            };
            /** @description Datos inválidos, documento incompleto, roles inexistentes o datos sincronizados desde Ciudadanía Digital */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description Sin sesión: falta el token de acceso, es inválido o expiró */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description Sin `users:manage` solo se editan los datos propios, sin estado, documento ni roles */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description El recurso no existe o fue eliminado */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description El correo o el documento pertenecen a otro usuario, o el cambio dejaría sin administradores activos */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
        };
    };
    UsersController_getPhoto_v1: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description Id del usuario */
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Imagen WebP */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "image/webp": string;
                };
            };
            /** @description Sin sesión: falta el token de acceso, es inválido o expiró */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description Sin `users:read` solo se puede descargar la foto propia */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "image/webp": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description El usuario no existe o no tiene foto */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "image/webp": components["schemas"]["ApiErrorResponseDto"];
                };
            };
        };
    };
    UsersController_getCover_v1: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description Id del usuario */
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Imagen WebP */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "image/webp": string;
                };
            };
            /** @description Sin sesión: falta el token de acceso, es inválido o expiró */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description Sin `users:read` solo se puede descargar la portada propia */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "image/webp": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description El usuario no existe o no tiene portada */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "image/webp": components["schemas"]["ApiErrorResponseDto"];
                };
            };
        };
    };
    UsersController_setRoles_v1: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description Id del usuario */
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["SetUserRolesDto"];
            };
        };
        responses: {
            /** @description Usuario con los roles nuevos */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["UserResponseDto"];
                };
            };
            /** @description Algunos roles no existen o están inactivos */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description Sin sesión: falta el token de acceso, es inválido o expiró */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description El rol activo no tiene el permiso `users:manage` */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description El recurso no existe o fue eliminado */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description El cambio dejaría sin administradores activos */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
        };
    };
    UsersController_unlock_v1: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description Id del usuario */
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Usuario desbloqueado */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["UserResponseDto"];
                };
            };
            /** @description Sin sesión: falta el token de acceso, es inválido o expiró */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description El rol activo no tiene el permiso `users:manage` */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description El recurso no existe o fue eliminado */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
        };
    };
    RolesController_permissions_v1: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Permisos disponibles */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PermissionDto"][];
                };
            };
            /** @description Sin sesión: falta el token de acceso, es inválido o expiró */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description El rol activo no tiene el permiso `roles:read` */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
        };
    };
    RolesController_findAll_v1: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Roles */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["RoleResponseDto"][];
                };
            };
            /** @description Sin sesión: falta el token de acceso, es inválido o expiró */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description El rol activo no tiene el permiso `roles:read` */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
        };
    };
    RolesController_create_v1: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["CreateRoleDto"];
            };
        };
        responses: {
            /** @description Rol creado */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["RoleResponseDto"];
                };
            };
            /** @description Datos inválidos: `message` lista cada regla incumplida */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description Sin sesión: falta el token de acceso, es inválido o expiró */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description El rol activo no tiene el permiso `roles:manage` */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description Ya existe un rol con ese código */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
        };
    };
    RolesController_findById_v1: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description Id del rol */
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Rol */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["RoleResponseDto"];
                };
            };
            /** @description Sin sesión: falta el token de acceso, es inválido o expiró */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description El rol activo no tiene el permiso `roles:read` */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description El recurso no existe o fue eliminado */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
        };
    };
    RolesController_remove_v1: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description Id del rol */
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Rol eliminado */
            204: {
                headers: {
                    [name: string]: unknown;
                };
                content?: never;
            };
            /** @description Los roles de sistema no se pueden eliminar */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description Sin sesión: falta el token de acceso, es inválido o expiró */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description El rol activo no tiene el permiso `roles:manage` */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description El recurso no existe o fue eliminado */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description El rol está asignado a usuarios */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
        };
    };
    RolesController_update_v1: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description Id del rol */
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["UpdateRoleDto"];
            };
        };
        responses: {
            /** @description Rol actualizado */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["RoleResponseDto"];
                };
            };
            /** @description Datos inválidos o cambio no permitido en un rol de sistema */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description Sin sesión: falta el token de acceso, es inválido o expiró */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description El rol activo no tiene el permiso `roles:manage` */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description El recurso no existe o fue eliminado */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
        };
    };
    ParametersController_findGroups_v1: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Grupos únicos en orden alfabético */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ParameterGroupResponseDto"][];
                };
            };
            /** @description Sin sesión: falta el token de acceso, es inválido o expiró */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
        };
    };
    ParametersController_findActiveByGroup_v1: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description Código del grupo, sin distinguir mayúsculas */
                group: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Paramétricas activas del grupo, en su orden */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ParameterResponseDto"][];
                };
            };
            /** @description Sin sesión: falta el token de acceso, es inválido o expiró */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
        };
    };
    ParametersController_findAll_v1: {
        parameters: {
            query?: {
                /** @description Número de página, desde 1 */
                page?: number;
                /** @description Registros por página, hasta 100 */
                limit?: number;
                /** @description Código del grupo */
                group?: string;
                /** @description Busca en el código y el nombre */
                search?: string;
                /** @description Filtra por estado */
                isActive?: boolean;
                /** @description Campo por el que se ordena; con el prefijo "-", en orden descendente */
                sort?: "group" | "-group" | "code" | "-code" | "name" | "-name" | "sortOrder" | "-sortOrder" | "isActive" | "-isActive" | "createdAt" | "-createdAt";
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Página de paramétricas */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ParametersListResponseDto"];
                };
            };
            /** @description Datos inválidos: `message` lista cada regla incumplida */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description Sin sesión: falta el token de acceso, es inválido o expiró */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description El rol activo no tiene el permiso `parameters:manage` */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
        };
    };
    ParametersController_create_v1: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["CreateParameterDto"];
            };
        };
        responses: {
            /** @description Paramétrica creada */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ParameterResponseDto"];
                };
            };
            /** @description Datos inválidos: `message` lista cada regla incumplida */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description Sin sesión: falta el token de acceso, es inválido o expiró */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description El rol activo no tiene el permiso `parameters:manage` */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description Ya existe ese código en el grupo */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
        };
    };
    ParametersController_update_v1: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description Id de la paramétrica */
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["UpdateParameterDto"];
            };
        };
        responses: {
            /** @description Paramétrica actualizada */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ParameterResponseDto"];
                };
            };
            /** @description Datos inválidos: `message` lista cada regla incumplida */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description Sin sesión: falta el token de acceso, es inválido o expiró */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description El rol activo no tiene el permiso `parameters:manage` */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description El recurso no existe o fue eliminado */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
        };
    };
    DocumentTemplatesController_findAll_v1: {
        parameters: {
            query?: {
                /** @description Número de página, desde 1 */
                page?: number;
                /** @description Registros por página, hasta 100 */
                limit?: number;
                /** @description Busca en el código y el nombre */
                search?: string;
                /** @description Filtra por estado; sin valor, lista activas y archivadas */
                isActive?: boolean;
                /** @description Campo por el que se ordena; con el prefijo "-", en orden descendente */
                sort?: "code" | "-code" | "name" | "-name" | "latestVersion" | "-latestVersion" | "createdAt" | "-createdAt" | "updatedAt" | "-updatedAt";
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Página de plantillas */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["DocumentTemplatesListResponseDto"];
                };
            };
            /** @description Datos inválidos: `message` lista cada regla incumplida */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description Sin sesión: falta el token de acceso, es inválido o expiró */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description El rol activo no tiene el permiso `document-templates:manage` */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
        };
    };
    DocumentTemplatesController_create_v1: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["CreateDocumentTemplateDto"];
            };
        };
        responses: {
            /** @description Plantilla creada */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["DocumentTemplateResponseDto"];
                };
            };
            /** @description Datos inválidos: `message` lista cada regla incumplida */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description Sin sesión: falta el token de acceso, es inválido o expiró */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description El rol activo no tiene el permiso `document-templates:manage` */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description Ya existe una plantilla con ese código */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
        };
    };
    DocumentTemplatesController_preview_v1: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["PreviewDocumentTemplateDto"];
            };
        };
        responses: {
            /** @description Documento PDF */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/pdf": string;
                };
            };
            /** @description Datos inválidos: `message` lista cada regla incumplida */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description Sin sesión: falta el token de acceso, es inválido o expiró */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description El rol activo no tiene el permiso `document-templates:manage` */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description El archivo supera el tamaño permitido */
            413: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description La plantilla o los datos no son válidos */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description El generador de PDF no está disponible o está ocupado; si está ocupado, `Retry-After` indica cuándo reintentar */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description Un servicio requerido no respondió dentro del plazo */
            504: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
        };
    };
    DocumentTemplatesController_findOne_v1: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description Id de la plantilla */
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Plantilla y versiones */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["DocumentTemplateDetailResponseDto"];
                };
            };
            /** @description Datos inválidos: `message` lista cada regla incumplida */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description Sin sesión: falta el token de acceso, es inválido o expiró */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description El rol activo no tiene el permiso `document-templates:manage` */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description El recurso no existe o fue eliminado */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
        };
    };
    DocumentTemplatesController_update_v1: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description Id de la plantilla */
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["UpdateDocumentTemplateDto"];
            };
        };
        responses: {
            /** @description Plantilla actualizada */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["DocumentTemplateResponseDto"];
                };
            };
            /** @description Datos inválidos: `message` lista cada regla incumplida */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description Sin sesión: falta el token de acceso, es inválido o expiró */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description El rol activo no tiene el permiso `document-templates:manage` */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description El recurso no existe o fue eliminado */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
        };
    };
    DocumentTemplatesController_findVersion_v1: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description Id de la plantilla */
                id: string;
                /** @description Número de versión */
                version: number;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Versión publicada */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["DocumentTemplateVersionResponseDto"];
                };
            };
            /** @description Datos inválidos: `message` lista cada regla incumplida */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description Sin sesión: falta el token de acceso, es inválido o expiró */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description El rol activo no tiene el permiso `document-templates:manage` */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description El recurso no existe o fue eliminado */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
        };
    };
    DocumentTemplatesController_thumbnail_v1: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description Id de la plantilla */
                id: string;
                /** @description Número de versión */
                version: number;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Imagen PNG */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "image/png": string;
                };
            };
            /** @description Datos inválidos: `message` lista cada regla incumplida */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description Sin sesión: falta el token de acceso, es inválido o expiró */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description El rol activo no tiene el permiso `document-templates:manage` */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description El recurso no existe o fue eliminado */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description La versión no se puede generar con el renderizador actual */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description El generador de PDF no está disponible o está ocupado; si está ocupado, `Retry-After` indica cuándo reintentar */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description Un servicio requerido no respondió dentro del plazo */
            504: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
        };
    };
    DocumentTemplatesController_publish_v1: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description Id de la plantilla */
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["PublishDocumentTemplateVersionDto"];
            };
        };
        responses: {
            /** @description Versión publicada */
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PublishedDocumentTemplateVersionDto"];
                };
            };
            /** @description Datos inválidos: `message` lista cada regla incumplida */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description Sin sesión: falta el token de acceso, es inválido o expiró */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description El rol activo no tiene el permiso `document-templates:manage` */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description El recurso no existe o fue eliminado */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description `baseVersion` ya no es la última versión publicada, o la plantilla está archivada */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description El archivo supera el tamaño permitido */
            413: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description La plantilla o los datos de prueba no son válidos */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description El generador de PDF no está disponible o está ocupado; si está ocupado, `Retry-After` indica cuándo reintentar */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description Un servicio requerido no respondió dentro del plazo */
            504: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
        };
    };
    DocumentTemplatesController_renderVersion_v1: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                /** @description Id de la plantilla */
                id: string;
                /** @description Número de versión */
                version: number;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["RenderDocumentTemplateVersionDto"];
            };
        };
        responses: {
            /** @description Documento PDF */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/pdf": string;
                };
            };
            /** @description Datos inválidos: `message` lista cada regla incumplida */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description Sin sesión: falta el token de acceso, es inválido o expiró */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description El rol activo no tiene el permiso `document-templates:manage` */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description El recurso no existe o fue eliminado */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description El archivo supera el tamaño permitido */
            413: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description Los datos no cumplen el contrato de la versión */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description El generador de PDF no está disponible o está ocupado; si está ocupado, `Retry-After` indica cuándo reintentar */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description Un servicio requerido no respondió dentro del plazo */
            504: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
        };
    };
    PreferencesController_get_v1: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Preferencias guardadas */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PreferencesResponseDto"];
                };
            };
            /** @description Sin sesión: falta el token de acceso, es inválido o expiró */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
        };
    };
    PreferencesController_replace_v1: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["UpdatePreferencesDto"];
            };
        };
        responses: {
            /** @description Preferencias guardadas */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["PreferencesResponseDto"];
                };
            };
            /** @description El documento no es un objeto o supera el tamaño permitido */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description Sin sesión: falta el token de acceso, es inválido o expiró */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
        };
    };
    TimestampController_findAvailablePlans_v1: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TimestampPlanResponseDto"][];
                };
            };
            /** @description Sin sesión: falta el token de acceso, es inválido o expiró */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
        };
    };
    TimestampController_findPlans_v1: {
        parameters: {
            query?: {
                /** @description Número de página, desde 1 */
                page?: number;
                /** @description Registros por página, hasta 100 */
                limit?: number;
                /** @description Busca en el código y el nombre */
                search?: string;
                /** @description Filtra por estado */
                isActive?: boolean;
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TimestampPlansListResponseDto"];
                };
            };
            /** @description Datos inválidos: `message` lista cada regla incumplida */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description Sin sesión: falta el token de acceso, es inválido o expiró */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description El rol activo no tiene el permiso `timestamp:manage` */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
        };
    };
    TimestampController_createPlan_v1: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["CreateTimestampPlanDto"];
            };
        };
        responses: {
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TimestampPlanResponseDto"];
                };
            };
            /** @description Datos inválidos: `message` lista cada regla incumplida */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description Sin sesión: falta el token de acceso, es inválido o expiró */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description El rol activo no tiene el permiso `timestamp:manage` */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description Ya existe un plan con ese código */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
        };
    };
    TimestampController_updatePlan_v1: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["UpdateTimestampPlanDto"];
            };
        };
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TimestampPlanResponseDto"];
                };
            };
            /** @description Datos inválidos: `message` lista cada regla incumplida */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description Sin sesión: falta el token de acceso, es inválido o expiró */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description El rol activo no tiene el permiso `timestamp:manage` */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description El recurso no existe o fue eliminado */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
        };
    };
    TimestampController_findMine_v1: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TimestampSubscriptionResponseDto"][];
                };
            };
            /** @description Sin sesión: falta el token de acceso, es inválido o expiró */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
        };
    };
    TimestampController_findAll_v1: {
        parameters: {
            query?: {
                /** @description Número de página, desde 1 */
                page?: number;
                /** @description Registros por página, hasta 100 */
                limit?: number;
                status?: "PENDIENTE_FIRMA" | "ACTIVA" | "SUSPENDIDA" | "CANCELADA";
            };
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TimestampSubscriptionsListResponseDto"];
                };
            };
            /** @description Datos inválidos: `message` lista cada regla incumplida */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description Sin sesión: falta el token de acceso, es inválido o expiró */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description El rol activo no tiene el permiso `timestamp:manage` */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
        };
    };
    TimestampController_request_v1: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["CreateTimestampSubscriptionDto"];
            };
        };
        responses: {
            201: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TimestampSubscriptionResponseDto"];
                };
            };
            /** @description Datos inválidos: `message` lista cada regla incumplida */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description Sin sesión: falta el token de acceso, es inválido o expiró */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description El recurso no existe o fue eliminado */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description Ya tiene una suscripción vigente o pendiente */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description Falta el documento de identidad */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description Un servicio requerido no está disponible */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
        };
    };
    TimestampController_contract_v1: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Documento PDF */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/pdf": string;
                };
            };
            /** @description Sin sesión: falta el token de acceso, es inválido o expiró */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description El recurso no existe o fue eliminado */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
        };
    };
    TimestampController_sign_v1: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["SignTimestampContractDto"];
            };
        };
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TimestampApiKeyResponseDto"];
                };
            };
            /** @description Datos inválidos: `message` lista cada regla incumplida */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description Sin sesión: falta el token de acceso, es inválido o expiró */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description El recurso no existe o fue eliminado */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description La operación entra en conflicto con los datos existentes */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description El archivo supera el tamaño permitido */
            413: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description La firma no es del titular, no es válida o el PDF no es el contrato */
            422: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description El proveedor externo respondió con un error */
            502: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description Un servicio requerido no está disponible */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
        };
    };
    TimestampController_rotateApiKey_v1: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TimestampApiKeyResponseDto"];
                };
            };
            /** @description Sin sesión: falta el token de acceso, es inválido o expiró */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description El recurso no existe o fue eliminado */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description La operación entra en conflicto con los datos existentes */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
        };
    };
    TimestampController_cancel_v1: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TimestampSubscriptionResponseDto"];
                };
            };
            /** @description Sin sesión: falta el token de acceso, es inválido o expiró */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description El recurso no existe o fue eliminado */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description La operación entra en conflicto con los datos existentes */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
        };
    };
    TimestampController_changeStatus_v1: {
        parameters: {
            query?: never;
            header?: never;
            path: {
                id: string;
            };
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/json": components["schemas"]["ChangeTimestampSubscriptionStatusDto"];
            };
        };
        responses: {
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["TimestampSubscriptionResponseDto"];
                };
            };
            /** @description Datos inválidos: `message` lista cada regla incumplida */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description Sin sesión: falta el token de acceso, es inválido o expiró */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description El rol activo no tiene el permiso `timestamp:manage` */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description El recurso no existe o fue eliminado */
            404: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description La operación entra en conflicto con los datos existentes */
            409: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
        };
    };
    TsaController_stamp_v1: {
        parameters: {
            query?: never;
            header: {
                /** @description Credencial de la suscripción */
                "X-Api-Key": string;
            };
            path?: never;
            cookie?: never;
        };
        requestBody: {
            content: {
                "application/timestamp-query": string;
            };
        };
        responses: {
            /** @description TimeStampResp DER (también en rechazo) */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/timestamp-reply": string;
                };
            };
            /** @description Datos inválidos: `message` lista cada regla incumplida */
            400: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description Sin sesión: falta el token de acceso, es inválido o expiró */
            401: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description Suscripción no activa o vencida */
            403: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description El archivo supera el tamaño permitido */
            413: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description Límite por minuto o cuota mensual */
            429: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description El proveedor externo respondió con un error */
            502: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
            /** @description Un servicio requerido no está disponible */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
        };
    };
    HealthController_live: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description El proceso está en ejecución */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HealthLiveDto"];
                };
            };
        };
    };
    HealthController_ready: {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        requestBody?: never;
        responses: {
            /** @description Lista para atender tráfico */
            200: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["HealthReadyDto"];
                };
            };
            /** @description La base de datos no está disponible */
            503: {
                headers: {
                    [name: string]: unknown;
                };
                content: {
                    "application/json": components["schemas"]["ApiErrorResponseDto"];
                };
            };
        };
    };
}
