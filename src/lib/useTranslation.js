import { useClinicStore } from '../store/useClinicStore';
import { getTranslations } from './i18n';

export function useTranslation() {
  const language = useClinicStore((state) => state.language);
  const setLanguage = useClinicStore((state) => state.setLanguage);

  return {
    language,
    setLanguage,
    t: getTranslations(language),
  };
}
