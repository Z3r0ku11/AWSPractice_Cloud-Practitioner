import google from '../assets/sign-in/google.png'
import microsoft from '../assets/sign-in/microsoft.svg'
import type { IdentityProvider } from './auth'
import styles from './SignInButtons.module.css'

interface Props {
  disabled: boolean
  /** Without a provider, Cognito asks for the password and the code of an administrator. */
  onChoose: (provider?: IdentityProvider) => void
}

export default function SignInButtons({ disabled, onChoose }: Props) {
  return (
    <div className={styles.providers}>
      <button type="button" className={`${styles.provider} ${styles.google}`} disabled={disabled} onClick={() => onChoose('Google')}>
        <img src={google} alt="" width="20" height="20" />
        Iniciar sesión con Google
      </button>
      <button type="button" className={`${styles.provider} ${styles.microsoft}`} disabled={disabled} onClick={() => onChoose('Microsoft')}>
        <img src={microsoft} alt="" width="21" height="21" />
        Iniciar sesión con Microsoft
      </button>
      <button type="button" className={styles.admin} disabled={disabled} onClick={() => onChoose()}>
        Ingreso de administración
      </button>
    </div>
  )
}
