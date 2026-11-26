import {defineField, defineType, type ValidationContext} from 'sanity'
import {ImageIcon} from '@sanity/icons'

import {
  LICENCE_OPTIONS,
  LICENCES,
  compatibleAdaptedLicences,
  licenceFor,
} from '../../lib/image-licences'
import {apiVersion} from '../env'
import {warnIfEmpty} from './validation'

/**
 * Image credit — attribution for a third-party photograph used in the Barrios
 * section (brief: "Neighbourhood Image Credits").
 *
 * Scope is deliberately narrow: this is not an asset manager. One document per
 * distinct image *version*, linked to the barrios it appears on, carrying what
 * the licence obliges us to publish — author, source, licence, and a note when
 * we have adapted the image. The public /image-credits page renders exactly
 * those fields; the "Interno" group (verification, notes) is never projected
 * into a public query.
 *
 * Studio labels are Spanish, field keys English, bilingual copy via the
 * internationalizedArray pattern — same conventions as `neighbourhood`.
 *
 * Nothing here is hard-required except the internal name: an editor must be
 * able to open a record and save what they know while they chase the rest. The
 * gaps that matter raise *warnings* instead, conditional on what the licence
 * actually obliges (see the rules below), and `warnIfEmpty` keeps the generated
 * TypeScript nullable so the frontend guards stay honest.
 */

type ImageCreditDoc = {
  licence?: string
  licenceUrl?: string
  sourceUrl?: string
  originalTitle?: string
  modified?: boolean
  adaptedLicence?: string
  onOverview?: boolean
  neighbourhoods?: unknown[]
  modificationNote?: Array<{language?: string; value?: string}>
}

const doc = (context: ValidationContext): ImageCreditDoc =>
  (context.document ?? {}) as unknown as ImageCreditDoc

const blank = (value?: string) => !value || value.trim().length === 0

/** True when an internationalized array has no usable text in any language. */
const noLocalizedText = (value: ImageCreditDoc['modificationNote']) =>
  !value?.some((entry) => !blank(entry?.value))

// Attribution isn't legally required under these, so an empty author is fine.
const NO_ATTRIBUTION_REQUIRED = ['cc0-1.0', 'public-domain', 'unsplash', 'pexels']

// These have no canonical deed in the licence table, so the URL must be given.
const NEEDS_LICENCE_URL = ['custom', 'public-domain']

export const imageCredit = defineType({
  name: 'imageCredit',
  title: 'Crédito de imagen',
  type: 'document',
  icon: ImageIcon,
  groups: [
    {name: 'image', title: 'Imagen', default: true},
    {name: 'licence', title: 'Licencia'},
    {name: 'modifications', title: 'Modificaciones'},
    {name: 'internal', title: 'Interno'},
  ],
  fields: [
    defineField({
      name: 'title',
      title: 'Nombre interno',
      description:
        'Solo para identificar el registro en el Studio, p. ej. "Gràcia — plaza de la Virreina". No se publica.',
      type: 'string',
      group: 'image',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'image',
      title: 'Imagen tal como aparece en la web',
      description:
        'Selecciona el MISMO archivo que ya está publicado en el barrio (pestaña "Seleccionar"). No vuelvas a subirlo: si subes una copia, la miniatura de los créditos no corresponderá a la foto de la página.',
      type: 'image',
      group: 'image',
      validation: (rule) => [
        rule
          .custom(
            warnIfEmpty(
              'Sin imagen no se puede mostrar a qué fotografía corresponde esta atribución.',
            ),
          )
          .warning(),
        // One record per distinct image version — a second record for the same
        // asset would publish the same attribution twice, and the two can drift.
        rule
          .custom(async (value, context) => {
            const ref = (value as {asset?: {_ref?: string}} | undefined)?.asset?._ref
            if (!ref) return true
            const id = (context.document?._id ?? '').replace(/^drafts\./, '')
            const duplicates = await context
              .getClient({apiVersion})
              .fetch<number>(
                `count(*[_type == "imageCredit" && image.asset._ref == $ref && !(_id in $ids)])`,
                {ref, ids: [id, `drafts.${id}`]},
              )
            return duplicates > 0
              ? 'Ya existe otro crédito para esta misma imagen. Usa un único registro por versión de la foto y añade ahí todos los barrios donde aparece.'
              : true
          })
          .warning(),
      ],
    }),
    defineField({
      name: 'neighbourhoods',
      title: 'Barrios donde aparece',
      description:
        'Una sola ficha puede cubrir varios barrios. La foto se mostrará en los créditos de cada uno de ellos.',
      type: 'array',
      group: 'image',
      of: [{type: 'reference', to: [{type: 'neighbourhood'}]}],
    }),
    defineField({
      name: 'onOverview',
      title: 'Aparece en la página de Barrios',
      description:
        'Márcalo si esta foto se ve en la página general de Barrios (la imagen de tarjeta del barrio).',
      type: 'boolean',
      group: 'image',
      initialValue: false,
    }),
    defineField({
      name: 'originalTitle',
      title: 'Título original de la fotografía',
      description: 'El título que consta en la fuente, si lo tiene.',
      type: 'string',
      group: 'image',
      validation: (rule) =>
        rule
          .custom((value: string | undefined, context) =>
            blank(value) && !blank(doc(context).sourceUrl)
              ? 'La página de origen suele indicar un título; cópialo tal cual si existe.'
              : true,
          )
          .warning(),
    }),
    defineField({
      name: 'creator',
      title: 'Autor o autora original',
      description:
        'Tal como pide la fuente, p. ej. "Nombre Apellido" o el nombre de usuario de Wikimedia Commons. No lo inventes ni lo traduzcas.',
      type: 'string',
      group: 'image',
      validation: (rule) =>
        rule
          .custom((value: string | undefined, context) => {
            if (!blank(value)) return true
            const {licence} = doc(context)
            if (licence && NO_ATTRIBUTION_REQUIRED.includes(licence)) return true
            return 'Las licencias CC BY y CC BY-SA obligan a citar al autor.'
          })
          .warning(),
    }),
    defineField({
      name: 'sourceUrl',
      title: 'URL de origen',
      description:
        'Preferiblemente la página del archivo concreto en Wikimedia Commons (la que empieza por "File:"), no la categoría ni la búsqueda.',
      type: 'url',
      group: 'image',
      validation: (rule) =>
        rule
          .custom(
            warnIfEmpty(
              'Indica de dónde procede la fotografía: la licencia exige poder enlazar la fuente.',
            ),
          )
          .warning(),
    }),
    defineField({
      name: 'extraAttribution',
      title: 'Avisos de atribución o copyright adicionales',
      description:
        'Texto que la fuente exige reproducir literalmente (p. ej. "© Nombre / Wikimedia Commons"). Se publica tal cual.',
      type: 'text',
      rows: 2,
      group: 'image',
    }),

    defineField({
      name: 'licence',
      title: 'Licencia',
      description:
        'La que figura en la página de origen. No asumas que una foto de Wikimedia Commons permite uso comercial: compruébalo.',
      type: 'string',
      group: 'licence',
      options: {list: LICENCE_OPTIONS},
      initialValue: 'unknown',
      validation: (rule) =>
        rule
          .custom((value: string | undefined) =>
            blank(value) || value === 'unknown'
              ? 'Licencia sin verificar. Confírmala en la página de origen antes de publicar la foto.'
              : true,
          )
          .warning(),
    }),
    defineField({
      name: 'licenceUrl',
      title: 'URL de la licencia',
      description:
        'Déjalo vacío para las licencias Creative Commons estándar: el enlace oficial se añade automáticamente. Rellénalo solo para una licencia personalizada o para justificar el dominio público.',
      type: 'url',
      group: 'licence',
      validation: (rule) =>
        rule
          .custom((value: string | undefined, context) => {
            if (!blank(value)) return true
            const {licence} = doc(context)
            return licence && NEEDS_LICENCE_URL.includes(licence)
              ? `"${licenceFor(licence)?.studioTitle ?? licence}" no tiene un enlace oficial propio: indica aquí la URL que acredita las condiciones de uso.`
              : true
          })
          .warning(),
    }),
    defineField({
      name: 'attributionRequirements',
      title: 'Requisitos de atribución específicos',
      description:
        'Condiciones que impone el autor o la fuente (formato del crédito, enlace obligatorio…). Se publican en la página de créditos.',
      type: 'text',
      rows: 3,
      group: 'licence',
    }),

    defineField({
      name: 'modified',
      title: 'Imagen modificada',
      description:
        'Márcalo si la foto publicada no es idéntica al original. Las licencias CC obligan a indicarlo.',
      type: 'boolean',
      group: 'modifications',
      initialValue: false,
    }),
    defineField({
      name: 'aiAssisted',
      title: 'Modificación con inteligencia artificial',
      type: 'boolean',
      group: 'modifications',
      initialValue: false,
      hidden: ({parent}) => !parent?.modified,
    }),
    defineField({
      name: 'modificationNote',
      title: 'Descripción de la modificación',
      description:
        'ES: "Imagen adaptada mediante inteligencia artificial, con ajustes de iluminación y tratamiento del color." · EN: "AI-assisted image adaptation, including lighting adjustments and colour grading."',
      type: 'internationalizedArrayText',
      group: 'modifications',
      hidden: ({parent}) => !parent?.modified,
      validation: (rule) =>
        rule
          .custom((value: ImageCreditDoc['modificationNote'], context) =>
            doc(context).modified && noLocalizedText(value)
              ? 'Describe la modificación en español y en inglés. Sin texto se publicará un aviso genérico.'
              : true,
          )
          .warning(),
    }),
    defineField({
      name: 'previousNotices',
      title: 'Avisos de modificación anteriores',
      description:
        'Si el archivo de origen ya era una adaptación, reproduce aquí el aviso que constaba en la fuente. Se publica tal cual.',
      type: 'text',
      rows: 2,
      group: 'modifications',
      hidden: ({parent}) => !parent?.modified,
    }),
    defineField({
      name: 'adaptedLicence',
      title: 'Licencia de la imagen adaptada',
      description:
        'Para un original CC BY-SA, la adaptación debe mantener la misma licencia ShareAlike o una versión posterior. Esto afecta solo a esta imagen adaptada, no al resto de la web.',
      type: 'string',
      group: 'modifications',
      options: {list: LICENCE_OPTIONS},
      hidden: ({parent}) => !parent?.modified,
      validation: (rule) =>
        rule
          .custom((value: string | undefined, context) => {
            const {modified, licence} = doc(context)
            if (!modified) return true
            const permitted = compatibleAdaptedLicences(licence)
            if (!permitted) return true
            const names = permitted
              .map((code) => LICENCES[code].studioTitle)
              .join(', ')
            const chosen = value?.trim() ?? ''
            if (!chosen)
              return `El original es ShareAlike: indica la licencia de la imagen adaptada (${names}).`
            return (permitted as string[]).includes(chosen)
              ? true
              : `"${licenceFor(chosen)?.studioTitle ?? chosen}" no es compatible con un original ShareAlike. Opciones permitidas: ${names}.`
          })
          .warning(),
    }),
    defineField({
      name: 'adaptedLicenceUrl',
      title: 'URL de la licencia de la imagen adaptada',
      description: 'Solo si no es una licencia Creative Commons estándar.',
      type: 'url',
      group: 'modifications',
      hidden: ({parent}) => !parent?.modified,
    }),

    defineField({
      name: 'verification',
      title: 'Estado de verificación',
      description: 'Uso interno. No se publica.',
      type: 'string',
      group: 'internal',
      options: {
        list: [
          {value: 'pending', title: 'Pendiente'},
          {value: 'verified', title: 'Verificada'},
          {value: 'notPermitted', title: 'No permitida'},
        ],
        layout: 'radio',
      },
      initialValue: 'pending',
    }),
    defineField({
      name: 'notes',
      title: 'Notas internas',
      description: 'Uso interno. No se publica.',
      type: 'text',
      rows: 3,
      group: 'internal',
    }),
  ],
  validation: (rule) =>
    rule
      .custom((value) => {
        const {neighbourhoods, onOverview} = (value ?? {}) as ImageCreditDoc
        return !onOverview && !neighbourhoods?.length
          ? 'Indica en qué barrio aparece la foto, o márcala como imagen de la página de Barrios. Si no, no se mostrará en los créditos.'
          : true
      })
      .warning(),
  orderings: [
    {title: 'Nombre', name: 'titleAsc', by: [{field: 'title', direction: 'asc'}]},
  ],
  preview: {
    select: {
      title: 'title',
      media: 'image',
      licence: 'licence',
      verification: 'verification',
      onOverview: 'onOverview',
      // Previews follow references, so this resolves the referenced barrio's
      // name. Only the first one: the preview store can return either the array
      // or a path through it, not both.
      barrio: 'neighbourhoods.0.name',
    },
    prepare({title, media, licence, verification, onOverview, barrio}) {
      const status = {
        pending: 'Pendiente',
        verified: 'Verificada',
        notPermitted: 'No permitida',
      }[verification as string]

      return {
        title: title || 'Crédito de imagen',
        subtitle: [
          barrio || (onOverview ? 'Página de Barrios' : 'Sin barrio'),
          licenceFor(licence)?.studioTitle,
          status,
        ]
          .filter(Boolean)
          .join(' · '),
        media,
      }
    },
  },
})
