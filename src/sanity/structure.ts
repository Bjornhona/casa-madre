import type {StructureResolver} from 'sanity/structure'
import {
  HomeIcon,
  PinIcon,
  CommentIcon,
  DocumentTextIcon,
  ImagesIcon,
  UsersIcon,
} from '@sanity/icons'

// https://www.sanity.io/docs/structure-builder-cheat-sheet
export const structure: StructureResolver = (S) =>
  S.list()
    .title('Casa Madre')
    .items([
      S.documentTypeListItem('property').title('Propiedades').icon(HomeIcon),
      S.documentTypeListItem('neighbourhood').title('Barrios').icon(PinIcon),
      // Attribution for the third-party photographs in the Barrios section.
      // Sits next to Barrios rather than inside it, so the route to the barrio
      // documents themselves is unchanged. "Por barrio" reuses the barrio list
      // as a picker: choosing one lists the credits that reference it.
      S.listItem()
        .title('Créditos de imágenes')
        .icon(ImagesIcon)
        .child(
          S.list()
            .title('Créditos de imágenes')
            .items([
              S.documentTypeListItem('imageCredit').title('Todos').icon(ImagesIcon),
              S.listItem()
                .title('Página de Barrios')
                .icon(ImagesIcon)
                .child(
                  S.documentList()
                    .title('Página de Barrios')
                    .filter('_type == "imageCredit" && onOverview == true'),
                ),
              S.divider(),
              S.listItem()
                .title('Por barrio')
                .icon(PinIcon)
                .child(
                  S.documentTypeList('neighbourhood')
                    .title('Por barrio')
                    .child((barrioId) =>
                      S.documentList()
                        .title('Créditos de imágenes')
                        .filter('_type == "imageCredit" && references($barrioId)')
                        .params({barrioId}),
                    ),
                ),
            ]),
        ),
      S.documentTypeListItem('testimonial').title('Testimonios').icon(CommentIcon),
      S.documentTypeListItem('journalPost').title('Artículos del Journal').icon(DocumentTextIcon),
      S.documentTypeListItem('agent').title('Equipo').icon(UsersIcon),
    ])
