# Privacy policy — approved copy

Status: approved draft, November 2026. Pending review by the client's gestora before launch.
This file is the canonical source for the /privacy page in both locales. Do not reword the
legal text; change it only here, then update the site from it.

## Implementation notes

Placeholders in square brackets are filled from `LEGAL_DATA` (src/lib/legal-data.ts), never hardcoded:

| Placeholder | Source | If empty |
| --- | --- | --- |
| [LEGAL_NAME] | LEGAL_DATA.legalName | Must not be empty: block the build or show a visible error in dev |
| [NIF] | LEGAL_DATA.taxId | Omit the whole line |
| [ADDRESS] | formatLegalAddress() | Omit the whole line |
| [EMAIL] | LEGAL_DATA.email | Must not be empty |
| [PHONE] | LEGAL_DATA.phone | Omit the whole line |
| [COOKIE_POLICY] | link to the cookie policy route in the current locale | — |

- Section numbering, headings and paragraph order must match this file exactly.
- "Última actualización" / "Last updated" is the date in this file, not LEGAL_DATA.lastUpdated,
  unless they are deliberately unified.
- Section 3, "Enviarte comunicaciones comerciales" / "Sending you marketing communications",
  stays only if the client will send newsletters. Pending decision; keep it until told otherwise.

---

## ES — Política de privacidad

En Casa Madre la confidencialidad forma parte de nuestra manera de trabajar. Tratamos tus datos personales con discreción y solo en la medida necesaria, de acuerdo con el Reglamento General de Protección de Datos (UE) 2016/679 (RGPD), la Ley Orgánica 3/2018 de Protección de Datos Personales y garantía de los derechos digitales (LOPDGDD) y la Ley 34/2002 de servicios de la sociedad de la información (LSSI).

### 1. Responsable del tratamiento

[LEGAL_NAME], que opera con el nombre comercial Casa Madre.

- NIF: [NIF]
- Domicilio: [ADDRESS]
- Correo electrónico: [EMAIL]
- Teléfono: [PHONE]

### 2. Qué datos tratamos

- Datos identificativos y de contacto: nombre, correo electrónico, teléfono.
- Información sobre lo que buscas o lo que nos encargas: tipo de propiedad, zona, presupuesto, características de tu inmueble.
- Si llegamos a trabajar juntos: los datos necesarios para la operación, incluida la documentación de identidad y la información que la ley nos obliga a recabar.
- El contenido de las comunicaciones que mantengas con nosotras.

Te pedimos que no nos facilites datos de salud ni otros datos especialmente protegidos.

### 3. Finalidades, base jurídica y plazo de conservación

**Atender tus consultas** (formulario de contacto, correo electrónico, teléfono o WhatsApp)

- Base jurídica: la aplicación de medidas precontractuales a tu petición (art. 6.1.b RGPD) y nuestro interés legítimo en responder a quien se dirige a nosotras (art. 6.1.f RGPD).
- Conservación: el tiempo necesario para responder y hasta un año después para dar seguimiento, salvo que se inicie una relación comercial.

**Prestar nuestros servicios** (compraventa, alquiler, búsqueda de propiedades, inversión, reformas, relocation, concierge y asesoramiento coordinado con nuestra red de profesionales)

- Base jurídica: la ejecución del contrato o encargo (art. 6.1.b RGPD).
- Conservación: mientras dure la relación y, después, durante los plazos legales aplicables: seis años para la documentación mercantil y contable, y el plazo de prescripción de las obligaciones fiscales y de las posibles acciones legales.

**Cumplir la normativa de prevención del blanqueo de capitales**

- Base jurídica: el cumplimiento de una obligación legal (art. 6.1.c RGPD). Como agentes inmobiliarias estamos obligadas por la Ley 10/2010 a identificar a nuestros clientes y conservar determinada documentación.
- Conservación: diez años desde la finalización de la relación o de la operación, según exige dicha ley.

**Enviarte comunicaciones comerciales** sobre propiedades y servicios

- Base jurídica: tu consentimiento (art. 6.1.a RGPD y art. 21 LSSI). Si ya eres cliente, podremos enviarte información sobre servicios similares a los contratados (art. 21.2 LSSI).
- Conservación: hasta que retires tu consentimiento o te des de baja, algo que puedes hacer en cualquier momento y en cada comunicación.

### 4. Datos obligatorios y edad mínima

Los campos marcados como obligatorios son necesarios para atender tu solicitud; sin ellos no podremos hacerlo. Para facilitarnos datos personales debes tener al menos 14 años (art. 7 LOPDGDD).

### 5. Destinatarios

No vendemos tus datos ni los cedemos con fines comerciales. Solo los compartimos en estos casos:

- **Proveedores que nos prestan servicios**, como alojamiento web, gestión de contenidos y correo electrónico. Actúan como encargados del tratamiento, únicamente siguiendo nuestras instrucciones y bajo contrato (art. 28 RGPD).
- **Partes necesarias para tu operación**, cuando sea preciso para llevarla a cabo: la otra parte de la compraventa o del alquiler, notarías, registros, entidades financieras, asesores y otros agentes que colaboren en ella.
- **Profesionales de nuestra red**, cuando nos pidas un servicio que ellos prestan (por ejemplo, reformas, relocation o concierge). Cada uno trata tus datos como responsable independiente.
- **Administraciones públicas y autoridades**, cuando exista una obligación legal.

Si te pones en contacto con nosotras por WhatsApp, ese servicio es prestado por WhatsApp Ireland Limited, que trata los datos conforme a su propia política de privacidad.

### 6. Transferencias internacionales

Algunos de nuestros proveedores pueden tratar datos fuera del Espacio Económico Europeo, en particular en Estados Unidos. En esos casos la transferencia se ampara en una decisión de adecuación de la Comisión Europea, como el Marco de Privacidad de Datos UE-EE. UU. para empresas certificadas, o en las cláusulas contractuales tipo aprobadas por la Comisión. Puedes solicitarnos más información sobre estas garantías.

### 7. Cookies

Esta web utiliza únicamente cookies técnicas, necesarias para su funcionamiento, que no requieren tu consentimiento. Encontrarás el detalle en nuestra [COOKIE_POLICY: Política de cookies].

### 8. Tus derechos

Puedes ejercer en cualquier momento tus derechos de acceso, rectificación, supresión, oposición, limitación del tratamiento y portabilidad, así como retirar el consentimiento que nos hayas dado, sin que ello afecte a la licitud del tratamiento anterior. No tomamos decisiones basadas únicamente en tratamientos automatizados.

Para ejercerlos, escríbenos a [EMAIL] con el asunto «Protección de datos», indicando el derecho que quieres ejercer. Solo te pediremos acreditar tu identidad si tenemos dudas razonables sobre ella. Te responderemos en el plazo de un mes.

Cuando la ley nos obligue a conservar ciertos datos, los mantendremos bloqueados, sin utilizarlos, hasta que termine ese plazo.

Si consideras que no hemos tratado tus datos correctamente, puedes presentar una reclamación ante la Agencia Española de Protección de Datos (www.aepd.es).

### 9. Seguridad

Aplicamos medidas técnicas y organizativas adecuadas al riesgo para proteger tus datos frente a su pérdida, alteración o acceso no autorizado.

### 10. Exactitud de los datos

Te agradecemos que nos comuniques cualquier cambio en tus datos para mantenerlos actualizados.

### 11. Enlaces a otros sitios

Esta web puede contener enlaces a sitios de terceros. No somos responsables de sus políticas de privacidad, por lo que te recomendamos consultarlas.

### 12. Cambios en esta política

Podemos actualizar esta política para adaptarla a cambios legales o en nuestros servicios. Te recomendamos revisarla periódicamente.

Última actualización: noviembre de 2026.

---

## EN — Privacy Policy

At Casa Madre, confidentiality is part of how we work. We handle your personal data with discretion and only to the extent necessary, in accordance with the General Data Protection Regulation (EU) 2016/679 (GDPR), Spanish Organic Law 3/2018 on Personal Data Protection and the Guarantee of Digital Rights (LOPDGDD), and Law 34/2002 on Information Society Services (LSSI).

### 1. Data controller

[LEGAL_NAME], trading as Casa Madre.

- Tax ID (NIF): [NIF]
- Address: [ADDRESS]
- Email: [EMAIL]
- Telephone: [PHONE]

### 2. What data we process

- Identification and contact details: name, email address, telephone number.
- Information about what you are looking for or what you ask us to do: property type, area, budget, details of your property.
- If we work together: the data needed for the transaction, including identity documents and the information the law requires us to collect.
- The content of your communications with us.

Please do not send us health data or other special categories of personal data.

### 3. Purposes, legal basis and retention

**Responding to your enquiries** (contact form, email, telephone or WhatsApp)

- Legal basis: taking steps at your request prior to entering into a contract (Art. 6(1)(b) GDPR), and our legitimate interest in responding to people who contact us (Art. 6(1)(f) GDPR).
- Retention: for as long as needed to respond, and up to one year afterwards for follow-up, unless a business relationship begins.

**Providing our services** (buying and selling, rentals, property search, investment, renovation, relocation, concierge, and advice coordinated with our network of professionals)

- Legal basis: performance of the contract or engagement (Art. 6(1)(b) GDPR).
- Retention: for the duration of the relationship and then for the applicable legal periods: six years for commercial and accounting records, and the limitation periods for tax obligations and possible legal claims.

**Complying with anti-money-laundering law**

- Legal basis: compliance with a legal obligation (Art. 6(1)(c) GDPR). As estate agents, we are required by Spanish Law 10/2010 to identify our clients and keep certain records.
- Retention: ten years from the end of the relationship or transaction, as that law requires.

**Sending you marketing communications** about properties and services

- Legal basis: your consent (Art. 6(1)(a) GDPR and Art. 21 LSSI). If you are already a client, we may send you information about services similar to those you engaged (Art. 21(2) LSSI).
- Retention: until you withdraw your consent or unsubscribe, which you can do at any time and from every message.

### 4. Required data and minimum age

Fields marked as required are needed to handle your request; without them we cannot do so. You must be at least 14 years old to provide us with personal data (Art. 7 LOPDGDD).

### 5. Recipients

We do not sell your data or share it for marketing purposes. We share it only in these cases:

- **Providers who supply services to us**, such as web hosting, content management and email. They act as processors, only on our instructions and under contract (Art. 28 GDPR).
- **Parties needed for your transaction**, where required to carry it out: the other party to the sale or rental, notaries, land registries, banks, advisers and other agents collaborating on it.
- **Professionals in our network**, when you ask us for a service they provide (for example renovation, relocation or concierge). Each processes your data as an independent controller.
- **Public authorities**, where there is a legal obligation.

If you contact us via WhatsApp, that service is provided by WhatsApp Ireland Limited, which processes data under its own privacy policy.

### 6. International transfers

Some of our providers may process data outside the European Economic Area, in particular in the United States. In those cases the transfer relies on an adequacy decision of the European Commission, such as the EU-US Data Privacy Framework for certified companies, or on the standard contractual clauses approved by the Commission. You may ask us for more information about these safeguards.

### 7. Cookies

This website uses only technical cookies that are necessary for it to work and do not require your consent. Details are in our [COOKIE_POLICY: Cookie Policy].

### 8. Your rights

You may at any time exercise your rights of access, rectification, erasure, objection, restriction of processing and data portability, and withdraw any consent you have given, without affecting the lawfulness of processing before its withdrawal. We do not make decisions based solely on automated processing.

To exercise them, email [EMAIL] with the subject line "Data protection", stating which right you wish to exercise. We will only ask you to prove your identity if we have reasonable doubts about it. We will reply within one month.

Where the law requires us to keep certain data, we will keep it blocked, without using it, until that period ends.

If you believe we have not handled your data correctly, you may lodge a complaint with the Spanish Data Protection Agency (www.aepd.es).

### 9. Security

We apply technical and organisational measures appropriate to the risk to protect your data against loss, alteration or unauthorised access.

### 10. Keeping your data accurate

Please let us know of any changes to your data so that we can keep it up to date.

### 11. Links to other websites

This website may contain links to third-party sites. We are not responsible for their privacy policies, so we recommend that you read them.

### 12. Changes to this policy

We may update this policy to reflect changes in the law or in our services. We recommend that you review it periodically.

Last updated: November 2026.
