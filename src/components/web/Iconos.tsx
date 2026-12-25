// Los pocos iconos de la web, dibujados con el mismo trazo. (La app usa los suyos y lucide; aquí no
// se carga: la portada tiene que pesar lo mínimo)
interface P { className?: string }
const Base = ({ className, children }: P & { children: React.ReactNode }) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden className={className}>{children}</svg>
);
export const Flecha = ({ className = 'h-5 w-5' }: P) => <Base className={className}><path d="M4.5 12h15M13 5.5l6.5 6.5-6.5 6.5" /></Base>;
export const FlechaAbajo = ({ className = 'h-5 w-5' }: P) => <Base className={className}><path d="m6 9.5 6 6 6-6" /></Base>;
export const Mas = ({ className = 'h-5 w-5' }: P) => <Base className={className}><path d="M12 5v14M5 12h14" /></Base>;
export const Cerrar = ({ className = 'h-6 w-6' }: P) => <Base className={className}><path d="m6 6 12 12M18 6 6 18" /></Base>;
export const Hecho = ({ className = 'h-5 w-5' }: P) => <Base className={className}><path d="m5 12.5 4.5 4.5L19 7.5" /></Base>;
export const MenuRayas = ({ className = 'h-6 w-6' }: P) => <Base className={className}><path d="M4 8h16M4 16h16" /></Base>;
export const Pausa = ({ className = 'h-5 w-5' }: P) => <Base className={className}><path d="M9 6v12M15 6v12" /></Base>;
export const Seguir = ({ className = 'h-5 w-5' }: P) => <Base className={className}><path d="M8 5.8v12.4L18 12z" /></Base>;
export const Buscar = ({ className = 'h-5 w-5' }: P) => <Base className={className}><path d="M10.500 4a6.500 6.500 0 1 0 0 13 6.500 6.500 0 0 0 0-13M15.200 15.200 20 20" /></Base>;
