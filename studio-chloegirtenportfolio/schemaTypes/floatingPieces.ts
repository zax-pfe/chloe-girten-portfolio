import {SparklesIcon} from '@sanity/icons/Sparkles'
import {defineArrayMember, defineField, defineType} from 'sanity'

// Singleton: a single document, registered in sanity.config.ts.
// The speed of the whole motion is set here, the speed, size and rotation of each image in its
// entry (floatingPiece). The rest of the motion (paths, directions...) stays in the frontend code.
export const floatingPieces = defineType({
  name: 'floatingPieces',
  title: 'Animated Background',
  type: 'document',
  icon: SparklesIcon,
  fields: [
    // The frontend's global speedMultiplier (same value as in the debug panel, same default).
    defineField({
      name: 'speed',
      title: 'Vitesse',
      description:
        'Vitesse de tout le mouvement : déplacement et rotation de toutes les œuvres. 0 = figées, plus haut = plus rapide. Par défaut : 0.3.',
      type: 'number',
      initialValue: 0.3,
      validation: (rule) => rule.min(0).max(5),
    }),
    defineField({
      name: 'pieces',
      title: 'Œuvres flottantes',
      description:
        "Œuvres qui flottent en fond du site, dans cet ordre (glisser-déposer pour le changer). « Add item » pour en créer une. Au clic, leur fiche s'ouvre.",
      type: 'array',
      of: [defineArrayMember({type: 'floatingPiece'})],
    }),
  ],
  preview: {
    prepare: () => ({title: 'Fond animé'}),
  },
})
