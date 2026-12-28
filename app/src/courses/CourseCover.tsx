import aif from '../assets/covers/aif-101.svg'
import capm from '../assets/covers/capm-101.svg'
import clf from '../assets/covers/clf-101.svg'
import ia1 from '../assets/covers/ia-n1.svg'
import ia2 from '../assets/covers/ia-n2.svg'
import ia3 from '../assets/covers/ia-n3.svg'
import pmp from '../assets/covers/pmp-201.svg'
import saa from '../assets/covers/saa-101.svg'
import scrum from '../assets/covers/sm-101.svg'

/** Own drawings of what each course works with: a schedule, a board, an architecture. None comes from PMI, Scrum.org or AWS. */
const COVERS: Record<string, string> = {
  'pmp-201': pmp,
  'capm-101': capm,
  'sm-101': scrum,
  'clf-101': clf,
  'aif-101': aif,
  'saa-101': saa,
  'ia-n1': ia1,
  'ia-n2': ia2,
  'ia-n3': ia3,
}

export default function CourseCover({ courseId }: { courseId: string }) {
  const cover = COVERS[courseId]
  return cover ? <img src={cover} alt="" width={480} height={270} /> : null
}
