# Política de cookies / Cookie policy — approved copy

Status: draft, December 2026. Pending review by the client and her gestora before launch.
This file is the canonical source for the /cookies page in both locales. Do not reword the
legal text; change it only here, then update the site from it.

## Implementation notes

Placeholders in square brackets are filled as follows:

| Placeholder | Source |
| --- | --- |
| [LOCALE_COOKIE] | The real name of the language cookie, as set in a browser |
| [LOCALE_DURATION] | Its real lifetime, in words ("sesión" / "session", "1 año" / "1 year") |
| [ACCESS_COOKIE] | The real name of the coming-soon bypass cookie |
| [ACCESS_DURATION] | Its real lifetime, in words |
| [PRIVACY_POLICY: label] | link to /privacy in the current locale |

- The cookie names and durations must come from a real browser check, not from reading code.
  If the browser shows any cookie not described here, stop and report it: the text below
  would then be untrue.
- The access-cookie line is shown only while the coming-soon gate is on. Remove it from the
  rendered page when NEXT_PUBLIC_COMING_SOON is not "true".
- The language cookie is exempt from consent only because the visitor chooses the language
  (AEPD cookie guide). It must be set only when the visitor switches language, never from
  automatic browser-language detection on first visit.
- Section numbering, headings and paragraph order must match this file exactly.

---

## ES — Política de cookies

En Casa Madre utilizamos solo las cookies imprescindibles para que esta web funcione. No utilizamos cookies de análisis, de publicidad ni de seguimiento, propias ni de terceros.

### 1. Qué son las cookies

Las cookies son pequeños archivos que una web guarda en tu dispositivo para recordar información entre una visita y otra, por ejemplo el idioma que has elegido.

### 2. Cookies que utilizamos

- **[LOCALE_COOKIE]** (Casa Madre): recuerda el idioma que eliges al cambiarlo en el menú. Solo se guarda si cambias de idioma. Duración: [LOCALE_DURATION].
- **[ACCESS_COOKIE]** (Casa Madre): permite a las personas autorizadas ver la web mientras está en preparación. No se instala a los visitantes. Duración: [ACCESS_DURATION].

Las personas que editan los contenidos de la web reciben además las cookies de sesión necesarias para identificarse en nuestro gestor de contenidos. No se instalan a los visitantes.

### 3. Por qué no te pedimos consentimiento

Estas cookies son técnicas: sirven para prestarte un servicio que tú has pedido, como ver la web en el idioma que has elegido. Por eso están exentas del deber de consentimiento previsto en el artículo 22.2 de la Ley 34/2002 de servicios de la sociedad de la información (LSSI), y esta web no muestra un aviso de cookies.

Si en el futuro utilizamos otras cookies, por ejemplo de análisis, actualizaremos esta política y te pediremos tu consentimiento antes de instalarlas, con la misma facilidad para aceptarlas que para rechazarlas.

### 4. Cómo eliminar o bloquear las cookies

Puedes eliminar o bloquear las cookies en cualquier momento desde la configuración de privacidad de tu navegador (Chrome, Safari, Firefox, Edge u otro). Si bloqueas la cookie de idioma, la web se mostrará en el idioma predeterminado.

### 5. Más información

El tratamiento de tus datos personales se describe en nuestra [PRIVACY_POLICY: Política de privacidad].

Última actualización: diciembre de 2026.

---

## EN — Cookie policy

At Casa Madre we use only the cookies this website needs to work. We do not use analytics, advertising or tracking cookies, our own or third-party.

### 1. What cookies are

Cookies are small files a website stores on your device to remember information between visits, such as the language you have chosen.

### 2. Cookies we use

- **[LOCALE_COOKIE]** (Casa Madre): remembers the language you choose when you change it in the menu. It is only stored if you change the language. Duration: [LOCALE_DURATION].
- **[ACCESS_COOKIE]** (Casa Madre): lets authorised people view the website while it is being prepared. It is not set for visitors. Duration: [ACCESS_DURATION].

People who edit the website's content also receive the session cookies needed to sign in to our content management system. These are not set for visitors.

### 3. Why we do not ask for your consent

These cookies are technical: they provide a service you have asked for, such as seeing the website in the language you chose. They are therefore exempt from the consent requirement in Article 22.2 of Spanish Law 34/2002 on Information Society Services (LSSI), and this website does not show a cookie banner.

If we use other cookies in the future, such as analytics, we will update this policy and ask for your consent before setting them, making it as easy to refuse them as to accept them.

### 4. How to delete or block cookies

You can delete or block cookies at any time in your browser's privacy settings (Chrome, Safari, Firefox, Edge or another). If you block the language cookie, the website will be shown in its default language.

### 5. More information

How we process your personal data is described in our [PRIVACY_POLICY: Privacy Policy].

Last updated: December 2026.
