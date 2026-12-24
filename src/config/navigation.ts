import { CalendarDays, CalendarPlus, Clapperboard, Settings, SlidersHorizontal, Speaker, Tag, type LucideIcon } from 'lucide-react';
import type { UserMode } from '../types';

export interface NavItem { icon: LucideIcon; label: string; href: string }

// Las secciones de «Mi cuenta» según lo que haces: a la izquierda en el ordenador y en una fila
// de pestañas en el móvil (layouts/PanelLayout.tsx)
export const NAVIGATION_CONFIG: Record<UserMode, NavItem[]> = {
    musician: [
        { icon: SlidersHorizontal, label: 'Mi ficha', href: '/panel/perfil' },
        { icon: CalendarDays, label: 'Calendario', href: '/panel/calendario' },
        { icon: Clapperboard, label: 'Fotos y vídeos', href: '/panel/multimedia' },
        { icon: Tag, label: 'Servicios y precios', href: '/panel/servicios' },
    ],
    organizer: [
        { icon: SlidersHorizontal, label: 'Mi ficha', href: '/panel/perfil-organizador' },
        { icon: CalendarDays, label: 'Calendario', href: '/panel/calendario' },
        { icon: CalendarPlus, label: 'Publicar un bolo', href: '/publicar' },
    ],
    provider: [
        { icon: Speaker, label: 'Mis servicios', href: '/panel/servicios-tecnicos' },
        { icon: SlidersHorizontal, label: 'Mi ficha', href: '/panel/perfil-tecnico' },
        { icon: CalendarDays, label: 'Calendario', href: '/panel/calendario' },
    ],
};

export const COMMON_LINKS: NavItem[] = [{ icon: Settings, label: 'Ajustes', href: '/panel/ajustes' }];
