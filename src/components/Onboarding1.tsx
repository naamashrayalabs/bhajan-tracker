import React, { useState, useMemo } from 'react';
import { Search, CheckCircle, Sparkles, HelpCircle } from 'lucide-react';
import { motion, AnimatePresence, MotionConfig } from 'motion/react';
import { Theme } from '../types';
import { BrandTitle } from './BrandTitle';
import { useLocalizedStrings } from '../strings';
import { saveGuruSelection } from '../backup';

interface Onboarding1Props {
  theme: Theme;
  onNext: () => void;
  language: 'en' | 'hi';
}

export interface GuruEntry {
  id: string;
  name: string;
  nameHi: string;
  location: string;
  locationHi: string;
  image: string;
}

export const GURUS: ReadonlyArray<GuruEntry> = [
  {
    id: 'premanand',
    name: 'Premanand Ji Maharaj',
    nameHi: 'प्रेमानंद जी महाराज',
    location: 'Radha Keli Kunj, Vrindavan',
    locationHi: 'राधा केलि कुंज, वृंदावन',
    image: '/gurus/premanand-ji-maharaj.webp',
  },
  {
    id: 'vinod-bihari',
    name: 'Vinod Bihari Das Ji Maharaj',
    nameHi: 'विनोद बिहारी दास जी महाराज',
    location: 'Priya Kunj Ashram, Barsana',
    locationHi: 'प्रिया कुंज आश्रम, बरसाना',
    image: '/gurus/vinod-bihari-das-ji-maharaj.jpg',
  },
  {
    id: 'rajendra-das',
    name: 'Rajendra Das Ji Maharaj',
    nameHi: 'राजेंद्र दास जी महाराज',
    location: 'Malook Peeth, Vrindavan',
    locationHi: 'मलूक पीठ, वृंदावन',
    image: '/gurus/rajendra-das-ji-maharaj.jpg',
  },
  {
    id: 'pran-krishna',
    name: 'Pran Krishna Das Ji Maharaj',
    nameHi: 'प्राण कृष्ण दास जी महाराज',
    location: 'Radha Kund, Goverdhan',
    locationHi: 'राधा कुंड, गोवर्धन',
    image: '/gurus/pran-krishna-das-ji-maharaj.webp',
  },
  {
    id: 'sharananand',
    name: 'Sharananand Ji Maharaj',
    nameHi: 'शरणानंद जी महाराज',
    location: 'Raman Reti, Gokul',
    locationHi: 'रमण रेती, गोकुल',
    image: '/gurus/sharnanand-ji-maharaj.webp',
  },
  {
    id: 'radha-bihari',
    name: 'Radha Bihari Das Ji Maharaj',
    nameHi: 'राधा बिहारी दास जी महाराज',
    location: 'Tatiya Sthan, Vrindavan',
    locationHi: 'टटिया स्थान, वृंदावन',
    image: '/gurus/radha-bihari-das-ji-maharaj.jpg',
  },
  {
    id: 'indresh-upadhyay',
    name: 'Indresh Upadhyay Ji',
    nameHi: 'इंद्रेश उपाध्याय जी',
    location: 'Shri Bhagwat Kripa Nikunj, Vrindavan',
    locationHi: 'श्री भागवत कृपा निकुंज, वृंदावन',
    image: '/gurus/indresh-upadhyay-ji.jpg',
  },
  {
    id: 'pundrik-goswami',
    name: 'Pundrik Goswami Ji',
    nameHi: 'पुंडरीक गोस्वामी जी',
    location: 'Radha Raman Temple, Vrindavan',
    locationHi: 'राधा रमण मंदिर, वृंदावन',
    image: '/gurus/pundrik-goswami-ji.jpg',
  },
  {
    id: 'gaurdas-maharaj',
    name: 'Gaurdas Maharaj Ji',
    nameHi: 'गौरदास महाराज जी',
    location: 'Shri Gaur Kripa Dham, Vrindavan',
    locationHi: 'श्री गौर कृपा धाम, वृंदावन',
    image: '/gurus/gaurdas-maharaj-ji.jpg',
  },
  {
    id: 'swami-nishchalananda',
    name: 'Swami Nishchalananda Saraswati Ji',
    nameHi: 'स्वामी निश्चलानंद सरस्वती जी',
    location: 'Govardhan Math, Puri',
    locationHi: 'गोवर्धन मठ, पुरी',
    image: '/gurus/swami-nishchalananda-saraswati-ji.jpg',
  },
  {
    id: 'shyam-sharan',
    name: 'Shyam Sharan Ji Maharaj',
    nameHi: 'श्याम शरण जी महाराज',
    location: 'Nimbark Sampradaya, Vrindavan',
    locationHi: 'निम्बार्क संप्रदाय, वृंदावन',
    image: '/gurus/shyamsharan-maharaj.png',
  },
  {
    id: 'radha-mohan-sharan',
    name: 'Radha Mohan Sharan Ji Maharaj',
    nameHi: 'राधा मोहन शरण जी महाराज',
    location: 'Braj Mandal, Govardhan',
    locationHi: 'ब्रज मंडल, गोवर्धन',
    image: '/gurus/radhamohan-maharaj.png',
  },
  {
    id: 'mahanidhi-madan-gopal',
    name: 'Mahanidhi Madan Gopal Das Babaji',
    nameHi: 'महानिधि मदन गोपाल दास बाबाजी',
    location: 'Radha Kund, Vrindavan',
    locationHi: 'राधा कुंड, वृंदावन',
    image: '/gurus/mahanidi-das-baba.png',
  },
  {
    id: 'padmanabh-sharan',
    name: 'Padmanabh Sharan Ji Maharaj',
    nameHi: 'पद्मनाभ शरण जी महाराज',
    location: 'Vaishnav Sampradaya, Vrindavan',
    locationHi: 'वैष्णव संप्रदाय, वृंदावन',
    image: '/gurus/padmnabh-sharan-ji.png',
  },
  {
    id: 'srila-premgopal-goswami',
    name: 'Srila Premgopal Goswami',
    nameHi: 'श्रील प्रेमगोपाल गोस्वामी',
    location: 'Nabadwip & Vrindavan',
    locationHi: 'नवद्वीप एवं वृंदावन',
    image: '/gurus/srila-premgopal-Goswami.png',
  },
  {
    id: 'shachinandan-maharaj',
    name: 'Shachinandan Ji Maharaj',
    nameHi: 'शचीनंदन जी महाराज',
    location: 'Vrindavan, Uttar Pradesh',
    locationHi: 'वृंदावन, उत्तर प्रदेश',
    image: '/gurus/shachinandan-maharaj.png',
  },
  {
    id: 'karun-dass',
    name: 'Karun Dass Ji Maharaj',
    nameHi: 'करुण दास जी महाराज',
    location: '108 Kutiya, Govardhan',
    locationHi: '108 कुटिया, गोवर्धन',
    image: '/gurus/karun-das-ji-maharaj.png',
  },
  {
    id: 'bv-vana-goswami',
    name: 'B.V. Vana Goswami Maharaj',
    nameHi: 'बी.वी. वन गोस्वामी महाराज',
    location: 'Gaudiya Vedanta, Vrindavan',
    locationHi: 'गौड़ीय वेदांत, वृंदावन',
    image: '/gurus/bv-vana-goswami-maharaj.png',
  },
  {
    id: 'govindrayji-mahoday',
    name: 'Shri Govindrayji Mahoday',
    nameHi: 'श्री गोविंदरायजी महोदय',
    location: 'Pushtimarg, Gujarat',
    locationHi: 'पुष्टिमार्ग, गुजरात',
    image: '/gurus/govind-rai-mahoday.png',
  },
  {
    id: 'sharnamkumarji-mahodayshri',
    name: 'Shri Sharnamkumarji Mahodayshri',
    nameHi: 'श्री शरणमकुमारजी महोदयश्री',
    location: 'Pushtimarg, Vadodara',
    locationHi: 'पुष्टिमार्ग, वडोदरा',
    image: '/gurus/sharanam-mahodaya.png',
  },
  {
    id: 'bv-madhusudana-maharaja',
    name: 'BV Madhusudana Maharaja',
    nameHi: 'बी.वी. मधुसूदन महाराज',
    location: 'Gaudiya Vedanta, Vrindavan',
    locationHi: 'गौड़ीय वेदांत, वृंदावन',
    image: '/gurus/bv-madhusudhan-maharaj.png',
  },
  {
    id: 'dwarkeshlalji-maharaj',
    name: 'Dwarkeshlalji Maharaj',
    nameHi: 'द्वारकेशलालजी महाराज',
    location: 'Pushtimarg, Ahmedabad',
    locationHi: 'पुष्टिमार्ग, अहमदाबाद',
    image: '/gurus/dwarkeshlal-maharaj.png',
  },
  {
    id: 'yadunathji-mahodayshri',
    name: 'Shri Yadunathji Mahodayshri',
    nameHi: 'श्री यदुनाथजी महोदयश्री',
    location: 'Pushtimarg, Gujarat',
    locationHi: 'पुष्टिमार्ग, गुजरात',
    image: '/gurus/yadunath-maharaj.png',
  },
  {
    id: 'satyanarayana-dasa-babaji',
    name: 'Satyanarayana Dasa Babaji',
    nameHi: 'सत्यनारायण दास बाबाजी',
    location: 'Jiva Institute, Vrindavan',
    locationHi: 'जीवा संस्थान, वृंदावन',
    image: '/gurus/satyanaran-das-baba.png',
  },
];

export function getLocalizedGuruText(
  guru: GuruEntry,
  language: 'en' | 'hi'
): { name: string; location: string } {
  if (language === 'hi') {
    return {
      name: guru.nameHi,
      location: guru.locationHi,
    };
  }
  return {
    name: guru.name,
    location: guru.location,
  };
}

export function Onboarding1({ theme, onNext, language: _language }: Onboarding1Props) {
  const { locale, strings } = useLocalizedStrings();
  const copy = strings.onboarding1;
  const [selectedGuru, setSelectedGuru] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [customGuruName, setCustomGuruName] = useState('');
  const [customSampradaya, setCustomSampradaya] = useState('');
  const [customGuruTouched, setCustomGuruTouched] = useState(false);

  const filteredGurus = useMemo(() => {
    const trimmed = searchQuery.trim();
    if (!trimmed) return GURUS;
    const lowerQuery = trimmed.toLowerCase();
    return GURUS.filter(
      (g) =>
        g.name.toLowerCase().includes(lowerQuery) ||
        g.location.toLowerCase().includes(lowerQuery) ||
        g.nameHi.includes(trimmed) ||
        g.locationHi.includes(trimmed)
    );
  }, [searchQuery]);

  const handleContinue = () => {
    if (selectedGuru) {
      saveGuruSelection(selectedGuru, customGuruName, customSampradaya);
      onNext();
    }
  };

  const getCardClass = (isSelected: boolean) => {
    const base =
      'w-full p-[22px] rounded-[24px] flex items-center gap-4 text-left cursor-pointer tactile-selection-card tactile-focus';
    return isSelected
      ? `${base} bg-action-bg border-border-action`
      : `${base} bg-surface hover:border-primary/40`;
  };

  const getTitleClass = (isSelected: boolean) =>
    `text-sm font-semibold transition-colors duration-[250ms] ${
      isSelected ? 'text-action-fg' : 'text-foreground'
    }`;

  const getSubtitleClass = (isSelected: boolean) =>
    `text-xs transition-colors duration-[250ms] mt-0.5 ${
      isSelected ? 'text-action-subtle' : 'text-text-muted'
    }`;

  const getAvatarClass = (isSelected: boolean) =>
    `w-11 h-11 rounded-full flex items-center justify-center shrink-0 overflow-hidden transition-colors duration-[250ms] ${
      isSelected
        ? 'bg-action-chip text-action-fg'
        : 'bg-surface-muted text-text-muted'
    }`;

  const getIconColorClass = (isSelected: boolean) =>
    isSelected ? 'text-action-fg' : 'text-text-muted';

  return (
    <MotionConfig reducedMotion="user">
    <div className="h-full flex flex-col bg-background">
      <div className="mx-6 mt-5 mb-6 h-1.5 w-full max-w-[calc(100%-3rem)] rounded-full overflow-hidden bg-progress-track">
        <div className="h-full rounded-full transition-all duration-500 motion-reduce:transition-none bg-action-bg" style={{ width: '33.33%' }} />
      </div>

      <div className="px-6 mb-6">
        <h1 className="text-2xl font-semibold text-foreground tracking-tight leading-snug">
          {(() => {
            const [before, after = ''] = copy.welcomeHeading.split('{brand}');
            return (
              <>
                {before}
                <BrandTitle />
                {after}
              </>
            );
          })()}
        </h1>
        <p className="text-sm text-text-muted mt-2 leading-relaxed">
          {copy.subtitle}
        </p>
      </div>

      <h2 className="px-6 mb-3 text-base font-semibold text-foreground leading-snug">
        {copy.question}
      </h2>

      <div className="mx-6 mb-4 flex items-center gap-2 bg-surface border border-border-subtle rounded-xl px-4 py-3">
        <Search size={16} className="text-text-muted shrink-0" />
        <input
          type="text"
          placeholder={copy.searchPlaceholder}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="flex-1 bg-transparent outline-none text-sm text-foreground placeholder:text-text-muted"
        />
      </div>

      <div className="flex-1 overflow-y-auto px-6 flex flex-col gap-3 pb-4">
        {filteredGurus.map((guru) => {
          const isSelected = selectedGuru === guru.id;
          const localized = getLocalizedGuruText(guru, locale);
          return (
            <button
              type="button"
              key={guru.id}
              aria-pressed={isSelected}
              onClick={() => setSelectedGuru(guru.id)}
              className={getCardClass(isSelected)}
            >
              <div className={getAvatarClass(isSelected)}>
                {guru.image ? (
                  <img src={guru.image} alt={localized.name} className="w-full h-full object-cover" />
                ) : (
                  <span className="text-sm font-bold">
                    {localized.name.charAt(0)}
                  </span>
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className={getTitleClass(isSelected)}>{localized.name}</p>
                <p className={getSubtitleClass(isSelected)}>{localized.location}</p>
              </div>
              <CheckCircle
                size={16}
                className={`transition-colors duration-[250ms] ${isSelected ? 'text-action-fg' : 'invisible'}`}
              />
            </button>
          );
        })}

        <button
          type="button"
          aria-pressed={selectedGuru === 'other'}
          onClick={() => setSelectedGuru('other')}
          className={getCardClass(selectedGuru === 'other')}
        >
          <div className={getAvatarClass(selectedGuru === 'other')}>
            <Sparkles size={20} className={getIconColorClass(selectedGuru === 'other')} />
          </div>
          <div className="flex-1 min-w-0">
            <p className={getTitleClass(selectedGuru === 'other')}>{copy.otherGuruTitle}</p>
            <p className={getSubtitleClass(selectedGuru === 'other')}>{copy.otherGuruSubtitle}</p>
          </div>
          <CheckCircle
            size={16}
            className={`transition-colors duration-[250ms] ${selectedGuru === 'other' ? 'text-action-fg' : 'invisible'}`}
          />
        </button>

        <AnimatePresence initial={false}>
          {selectedGuru === 'other' && (
            <motion.div
              initial={{ opacity: 0, height: 0, marginTop: 0 }}
              animate={{ opacity: 1, height: 'auto', marginTop: 4, marginBottom: 8 }}
              exit={{ opacity: 0, height: 0, marginTop: 0, marginBottom: 0 }}
              transition={{ duration: 0.2, ease: 'easeInOut' }}
              className="flex flex-col gap-3 overflow-hidden px-1 shrink-0"
            >
              <div>
                <input
                  type="text"
                  placeholder={copy.otherGuruNamePlaceholder}
                  value={customGuruName}
                  onChange={(e) => {
                    setCustomGuruName(e.target.value);
                    setCustomGuruTouched(true);
                  }}
                  onBlur={() => setCustomGuruTouched(true)}
                  className={`w-full px-5 py-4 rounded-[20px] bg-surface border-2 text-sm text-foreground placeholder:text-text-muted outline-none transition-all duration-200 ${
                    customGuruName.trim() === '' && customGuruTouched
                      ? 'border-destructive/80 focus:border-destructive'
                      : 'border-border-tactile focus:border-primary'
                  }`}
                />
                {customGuruName.trim() === '' && customGuruTouched && (
                  <p className="text-xs text-destructive mt-1.5 ml-3 font-medium">
                    {copy.otherGuruNameError}
                  </p>
                )}
              </div>

              <input
                type="text"
                placeholder={copy.otherGuruSampradayaPlaceholder}
                value={customSampradaya}
                onChange={(e) => setCustomSampradaya(e.target.value)}
                className="w-full px-5 py-4 rounded-[20px] bg-surface border-2 text-sm text-foreground placeholder:text-text-muted outline-none transition-all duration-200 border-border-tactile focus:border-primary"
              />
            </motion.div>
          )}
        </AnimatePresence>

        <button
          type="button"
          aria-pressed={selectedGuru === 'not-initiated'}
          onClick={() => setSelectedGuru('not-initiated')}
          className={getCardClass(selectedGuru === 'not-initiated')}
        >
          <div className={getAvatarClass(selectedGuru === 'not-initiated')}>
            <HelpCircle size={20} className={getIconColorClass(selectedGuru === 'not-initiated')} />
          </div>
          <div className="flex-1 min-w-0">
            <p className={getTitleClass(selectedGuru === 'not-initiated')}>{copy.notInitiatedTitle}</p>
            <p className={getSubtitleClass(selectedGuru === 'not-initiated')}>{copy.notInitiatedSubtitle}</p>
          </div>
          <CheckCircle
            size={16}
            className={`transition-colors duration-[250ms] ${selectedGuru === 'not-initiated' ? 'text-action-fg' : 'invisible'}`}
          />
        </button>
      </div>

      <div className="mx-6 mb-8 shrink-0 mt-auto">
        <button
          type="button"
          onClick={handleContinue}
          disabled={!selectedGuru || (selectedGuru === 'other' && !customGuruName.trim())}
          className={`w-full py-4 rounded-full font-semibold text-[15px] min-h-[56px] uppercase tracking-wide flex items-center justify-center tactile-primary tactile-focus ${
            (!selectedGuru || (selectedGuru === 'other' && !customGuruName.trim()))
              ? 'bg-surface-muted text-text-muted cursor-not-allowed pointer-events-none'
              : 'bg-action-bg text-action-fg cursor-pointer'
          }`}
        >
          {copy.continueButton}
        </button>
      </div>
    </div>
    </MotionConfig>
  );
}
