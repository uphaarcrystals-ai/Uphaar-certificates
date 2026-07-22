export type Crystal = {
  id: string
  name: string
  indian_name: string | null
  ri: string | null
  sg: string | null
  hardness: string | null
  default_colour: string | null
  default_shape: string | null
  /** Mineral family, e.g. Quartz / Chalcedony / Corundum. */
  category: string | null
  /** Opaque stones have no conventional R.I.; labs record a spot reading. */
  opaque: boolean | null
}

export type Batch = {
  id: string
  crystal_name: string
  indian_name: string | null
  identification: string | null
  colour: string | null
  shape_cut: string | null
  beads: string | null
  weight_ct: string | null
  dimension: string | null
  ri: string | null
  sg: string | null
  hardness: string | null
  inclusions: string | null
  comment_type: string | null
  remark: string | null
  image_url: string | null
  issued_via_name: string | null
  issued_via_logo: string | null
  copies: number
  created_at: string
}

export type Certificate = {
  id: string
  batch_id: string
  report_no: string
  pin: string
  qr_token: string
  status: 'active' | 'revoked'
  revoked_reason: string | null
  scan_count: number
  first_scanned_at: string | null
  last_scanned_at: string | null
  issued_on: string
  created_at: string
}

export const COMMENT_TYPES = [
  'Natural',
  'Semi-Natural',
  'Treated',
  'Heated',
  'Synthetic',
  'Lab-Grown',
  'Assembled / Composite',
] as const

export const SHAPE_CUTS = [
  'Beads',
  'Round',
  'Oval',
  'Cabochon',
  'Faceted',
  'Tumble',
  'Raw / Rough',
  'Pyramid',
  'Sphere',
] as const

/** Fields shown on the printed card, in order. */
export const CARD_FIELDS: { key: keyof Batch; label: string }[] = [
  { key: 'colour', label: 'Colour' },
  { key: 'shape_cut', label: 'Shape & Cut' },
  { key: 'beads', label: 'No. of Beads' },
  { key: 'weight_ct', label: 'Weight' },
  { key: 'dimension', label: 'Dimension' },
  { key: 'sg', label: 'S.G.' },
  { key: 'ri', label: 'R.I.' },
  { key: 'hardness', label: 'Hardness' },
  { key: 'inclusions', label: 'Inclusions' },
  { key: 'indian_name', label: 'Indian Name' },
  { key: 'comment_type', label: 'Comments' },
  { key: 'remark', label: 'Remarks' },
]
