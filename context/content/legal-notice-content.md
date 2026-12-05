# Aviso legal / Legal notice — approved copy

Status: draft, December 2026. Pending review by the client and her gestora before launch.
This file is the canonical source for the /legal page in both locales. Do not reword the
legal text; change it only here, then update the site from it.

## Implementation notes

Placeholders in square brackets are filled from data, never hardcoded:

| Placeholder | Source | If empty |
| --- | --- | --- |
| [LEGAL_NAME] | LEGAL_DATA.legalName | Must not be empty: fail the build |
| [NIF] | LEGAL_DATA.taxId | Omit the whole line |
| [ADDRESS] | formatLegalAddress() | Always renders; shortens to the city when street and postcode are empty |
| [EMAIL] | LEGAL_DATA.email | Must not be empty |
| [PHONE] | LEGAL_DATA.phone | Omit the whole line |
| [DOMAIN] | LEGAL_DATA.domain | Must not be empty |
| [AICAT_LIST] | AGENT_AICATS_QUERY: one "Name — nº number" per agent with a number | Omit the whole line |
| [ANPIFF] | LEGAL_DATA.credentials.npiff | Omit the whole line |
| [PRIVACY_POLICY: label] | link to /privacy in the current locale | — |
| [COOKIE_POLICY: label] | link to /cookies in the current locale | — |
| [IMAGE_CREDITS: label] | link to /image-credits in the current locale | — |

- Section numbering, headings and paragraph order must match this file exactly.
- "Última actualización" / "Last updated" is the date at the end of each version.
- The ANPIFF line names its holder because it is a personal membership, not the agency's.

---

## ES — Aviso legal

En cumplimiento del artículo 10 de la Ley 34/2002, de 11 de julio, de servicios de la sociedad de la información y de comercio electrónico (LSSI), te informamos de los datos de la titular de este sitio web.

### 1. Titular del sitio web

[LEGAL_NAME], que opera con el nombre comercial Casa Madre.

- NIF: [NIF]
- Domicilio: [ADDRESS]
- Correo electrónico: [EMAIL]
- Teléfono: [PHONE]
- Sitio web: [DOMAIN]
- Agentes inmobiliarias inscritas en el Registre d'Agents Immobiliaris de Catalunya (AICAT): [AICAT_LIST]
- Asociación Nacional de Profesionales Inmobiliarios, Financieros y Fiscales (ANPIFF): [ANPIFF]

### 2. Objeto

Este sitio web ofrece información sobre los servicios inmobiliarios y de acompañamiento de Casa Madre y facilita el contacto con quienes estén interesados en ellos. El acceso es gratuito y no requiere registro.

### 3. Condiciones de uso

El uso de este sitio web implica la aceptación de este aviso legal. Te comprometes a utilizar el sitio y sus contenidos de forma lícita, sin dañar los derechos de terceros ni el funcionamiento del sitio, y a facilitar datos veraces cuando te pongas en contacto con nosotras.

### 4. Información sobre propiedades y servicios

La información sobre propiedades (descripciones, superficies, precios, imágenes y características) es orientativa, procede en parte de terceros y puede variar sin previo aviso. No constituye una oferta vinculante ni forma parte de ningún contrato. Salvo indicación en contrario, los precios no incluyen impuestos, gastos notariales y registrales ni honorarios.

El certificado de eficiencia energética de cada propiedad está a tu disposición si lo solicitas.

Algunos servicios, como el asesoramiento jurídico, fiscal y financiero, las reformas o los servicios de concierge, los prestan profesionales independientes de nuestra red, que responden de su propia actividad. Casa Madre coordina estos servicios.

### 5. Propiedad intelectual e industrial

Los contenidos de este sitio web (textos, imágenes, diseño, logotipos y código) pertenecen a Casa Madre o a terceros que han autorizado su uso, y están protegidos por la normativa de propiedad intelectual e industrial. Queda prohibida su reproducción, distribución o comunicación pública sin autorización expresa.

Algunas fotografías de la sección de barrios pertenecen a terceros y se utilizan conforme a sus licencias, detalladas en la página de [IMAGE_CREDITS: Créditos de imágenes].

Algunas imágenes ambientales de este sitio, que no corresponden a propiedades concretas, han sido creadas o editadas con herramientas de inteligencia artificial.

### 6. Responsabilidad

Casa Madre no se hace responsable de los daños que puedan derivarse del uso indebido de este sitio web, de interrupciones o errores técnicos ajenos a su control, ni de los contenidos de sitios de terceros a los que se pueda acceder mediante enlaces. Estos enlaces se ofrecen solo como referencia.

### 7. Protección de datos y cookies

El tratamiento de tus datos personales se describe en nuestra [PRIVACY_POLICY: Política de privacidad]. El uso de cookies se describe en nuestra [COOKIE_POLICY: Política de cookies].

### 8. Quejas y reclamaciones

Puedes dirigir cualquier queja o reclamación a [EMAIL]. Disponemos de hojas oficiales de queja, reclamación y denuncia a disposición de las personas consumidoras.

### 9. Legislación aplicable y jurisdicción

Este aviso legal se rige por la legislación española. Para cualquier controversia, serán competentes los juzgados y tribunales que correspondan conforme a la ley; si tienes la condición de consumidor, los de tu domicilio.

### 10. Modificaciones

Podemos actualizar este aviso legal para adaptarlo a cambios legales o en nuestros servicios. La versión vigente es la publicada en este sitio web.

Última actualización: diciembre de 2026.

---

## EN — Legal notice

In accordance with Article 10 of Spanish Law 34/2002 of 11 July on Information Society Services and Electronic Commerce (LSSI), we provide the details of the owner of this website.

### 1. Website owner

[LEGAL_NAME], trading as Casa Madre.

- Tax ID (NIF): [NIF]
- Address: [ADDRESS]
- Email: [EMAIL]
- Telephone: [PHONE]
- Website: [DOMAIN]
- Estate agents registered in the Registre d'Agents Immobiliaris de Catalunya (AICAT): [AICAT_LIST]
- Asociación Nacional de Profesionales Inmobiliarios, Financieros y Fiscales (ANPIFF): [ANPIFF]

### 2. Purpose

This website provides information about Casa Madre's property and support services and makes it easy for anyone interested to get in touch. Access is free and requires no registration.

### 3. Terms of use

By using this website you accept this legal notice. You agree to use the site and its content lawfully, without harming the rights of others or the operation of the site, and to provide accurate information when you contact us.

### 4. Information about properties and services

Property information (descriptions, surface areas, prices, images and features) is for guidance only, comes in part from third parties and may change without notice. It is not a binding offer and does not form part of any contract. Unless stated otherwise, prices do not include taxes, notary and land registry costs, or fees.

The energy performance certificate for each property is available on request.

Some services, such as legal, tax and financial advice, renovation, or concierge services, are provided by independent professionals in our network, who are responsible for their own work. Casa Madre coordinates these services.

### 5. Intellectual and industrial property

The content of this website (text, images, design, logos and code) belongs to Casa Madre or to third parties who have authorised its use, and is protected by intellectual and industrial property law. It may not be reproduced, distributed or made publicly available without express permission.

Some photographs in the neighbourhoods section belong to third parties and are used under their licences, detailed on the [IMAGE_CREDITS: Image credits] page.

Some ambient images on this site, which do not depict specific properties, were created or edited with artificial intelligence tools.

### 6. Liability

Casa Madre is not liable for damage arising from misuse of this website, from interruptions or technical errors beyond its control, or for the content of third-party sites reached through links. Such links are provided for reference only.

### 7. Data protection and cookies

How we process your personal data is described in our [PRIVACY_POLICY: Privacy Policy]. Our use of cookies is described in our [COOKIE_POLICY: Cookie Policy].

### 8. Complaints

You can send any complaint to [EMAIL]. Official complaint forms are available to consumers.

### 9. Applicable law and jurisdiction

This legal notice is governed by Spanish law. Any dispute will be heard by the courts that have jurisdiction under the law; if you are a consumer, by the courts of your place of residence.

### 10. Changes

We may update this legal notice to reflect changes in the law or in our services. The version in force is the one published on this website.

Last updated: December 2026.
