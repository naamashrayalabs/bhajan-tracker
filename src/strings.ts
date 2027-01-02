import { useEffect, useState } from 'react';

// BILINGUAL RULE: Whenever any UI copy, screen, or feature is added or updated,
// its Hindi (`hi`) version in `STRINGS_HI` must be added or updated simultaneously.

export const STRINGS = {
  splash: {
    tagline: 'Harer Nāmaiva Kevalam',
  },
  auth: {
    tagline: 'Your sadhana. Tracked with devotion.',
    languageToggleAria: 'Choose language',
    continueWithGoogle: 'Continue with Google',
    continueWithEmail: 'Continue with Email',
    orDivider: 'or',
    continueAsGuest: 'Continue as Guest',
    localOnlyNote: 'Progress stays local on this device',
    localModeNotice:
      'Local-only mode is active on this device. Continue as Guest to start your sadhana.',
    termsNotice: 'By continuing, you agree to our Terms and Privacy Policy',
    termsNoticePrefix: 'By continuing, you agree to our ',
    termsLinkLabel: 'Terms',
    termsNoticeConjunction: ' and ',
    privacyLinkLabel: 'Privacy Policy',
    termsNoticeSuffix: '',
    offlineLegalMessage:
      'Full policy requires an internet connection and remains published at https://www.bhajantracker.com.',
    signInTab: 'Sign In',
    signUpTab: 'Sign Up',
    resetTab: 'Reset',
    emailPlaceholder: 'Email address',
    passwordPlaceholder: 'Password (min 6 chars)',
    pleaseWait: 'Please wait...',
    signInButton: 'Sign In',
    createAccountButton: 'Create Account',
    sendResetLinkButton: 'Send Reset Link',
    backToOptions: 'Back to options',
    enterEmailError: 'Please enter your email address.',
    passwordLengthError: 'Password must be at least 6 characters.',
    resetEmailSent: 'Password reset email sent. Check your inbox.',
    signupCheckInbox:
      'Account created. If email confirmation is required, check your inbox before signing in.',
  },
  languageScreen: {
    title: 'Choose Your Language',
    subtitle: 'You can change this anytime in Settings',
    englishTitle: 'English',
    englishSubtitle: 'Continue in English',
    hindiTitle: 'हिंदी',
    hindiSubtitle: 'हिंदी में जारी रखें',
    lightModeAria: 'Light mode',
    darkModeAria: 'Dark mode',
    brandFooter: 'Bhajan Tracker',
  },
  onboarding1: {
    welcomeHeading: 'Welcome to {brand}',
    subtitle: "Let's personalize your daily sadhana and chanting journey",
    question: 'Are you initiated by a Guru?',
    searchPlaceholder: 'Search Gurudev...',
    otherGuruTitle: 'Other Gurudev',
    otherGuruSubtitle: 'Custom spiritual master',
    otherGuruNamePlaceholder: "Enter your Guru's name",
    otherGuruNameError: "* Please enter the Guru's name to continue",
    otherGuruSampradayaPlaceholder: 'Sampradaya (Optional)',
    notInitiatedTitle: 'Not yet initiated',
    notInitiatedSubtitle: "I'm exploring my path",
    continueButton: 'CONTINUE',
  },
  onboardingFeatures: {
    title: 'Choose Your Practices',
    subtitle: 'Select the parts of Bhajan Tracker you want to start with.',
    options: [
      {
        id: 'naamJap',
        title: 'Naam Jap',
        subtitle: 'Daily chanting, tapping, typing & timer',
      },
      {
        id: 'mantra',
        title: 'Mantra Practice',
        subtitle: 'Separate initiated Mantra tracking',
      },
      {
        id: 'brahmacharya',
        title: 'Brahmacharya',
        subtitle: 'Calm daily self-mastery inside Lifestyle',
      },
      {
        id: 'wakeUp',
        title: 'Wake Up',
        subtitle: 'Quiet morning anchor inside Lifestyle',
      },
    ] as const,
    validationHint: 'Select at least 1 practice to continue.',
    privacyNote: 'Your choices stay on this device and can be changed anytime in Settings.',
    continueButton: 'CONTINUE',
  },
  onboarding2: {
    stepLabel: 'STEP 2 OF 3',
    title: 'Your Current Practice',
    question: 'Do you currently do Naam Jap?',
    options: [
      { label: 'Yes, regularly', value: 'regular' },
      { label: 'Sometimes', value: 'sometimes' },
      { label: 'I want to start', value: 'new' },
    ] as const,
    continueButton: 'CONTINUE',
  },
  onboarding3: {
    stepLabel: 'STEP 3 OF 3',
    title: 'Set Your Daily Target',
    subtitle: 'Choose what feels calm and steady for your daily practice.',
    units: {
      naam: 'Naam',
      maala: 'Maala',
      time: 'Time',
    },
    inputPlaceholder: 'Enter your daily target',
    unitPerDay: {
      naam: 'Naam per day',
      maalaSingular: 'Maala per day',
      maalaPlural: 'Malas per day',
      time: 'Minutes per day',
    },
    suggestionPrefix: 'Suggested starter:',
    suggestionLabel: {
      naam: (formatted: string) => `${formatted} naam`,
      maala: (formatted: string, isSingular: boolean) =>
        `${formatted} ${isSingular ? 'maala' : 'maalas'}`,
      time: (formattedDuration: string) => formattedDuration,
    },
    conversionMaala: (
      maalasFormatted: string,
      naamFormatted: string,
      isSingular: boolean,
      unitWord: string = 'naam'
    ) => `${maalasFormatted} ${isSingular ? 'maala' : 'maalas'} = ${naamFormatted} ${unitWord}`,
    conversionNaam: (
      naamFormatted: string,
      maalasFormatted: string,
      isSingular: boolean,
      unitWord: string = 'naam'
    ) => `${naamFormatted} ${unitWord} = ${maalasFormatted} ${isSingular ? 'maala' : 'maalas'}`,
    conversionWeightedCounter: (
      countFormatted: string,
      weightFormatted: string,
      totalNaamFormatted: string,
      maalasFormatted: string,
      isMaalaSingular: boolean,
      unitWord: string = 'naam',
      _isCountSingular: boolean = false
    ) =>
      `${countFormatted} ${unitWord} = ${maalasFormatted} ${isMaalaSingular ? 'maala' : 'maalas'} · ${countFormatted} × ${weightFormatted} = ${totalNaamFormatted} names`,
    conversionWeightedMaala: (
      maalasFormatted: string,
      chantsFormatted: string,
      weightFormatted: string,
      totalNaamFormatted: string,
      isMaalaSingular: boolean = false,
      unitWord: string = 'naam'
    ) =>
      `${maalasFormatted} ${isMaalaSingular ? 'maala' : 'maalas'} = ${chantsFormatted} ${unitWord} · ${chantsFormatted} × ${weightFormatted} = ${totalNaamFormatted} names`,
    conversionTime: (durationFormatted: string) =>
      `Daily time goal: ${durationFormatted}`,
    trackingTitle: 'How do you like to practice? (optional)',
    trackingHint: 'Select one or more',
    trackingOptions: [
      { id: 'maala', label: 'Maala' },
      { id: 'counter', label: 'Counter' },
      { id: 'time', label: 'Time' },
      { id: 'inapp', label: 'In-app Jap' },
    ] as const,
    enterButton: 'Enter',
    changeAnytime: 'You can change this anytime.',
    cta: 'Begin My Sadhana →',
  },
  home: {
    brandFirst: 'Bhajan',
    brandSecond: 'Tracker',
    settingsLabel: 'Open settings',
    navHome: 'Home',
    navNaamJap: 'Naam Jap',
    navLifestyle: 'Lifestyle',
    naamJapPlaceholder: 'Naam Jap Screen',
    settingsPlaceholder: 'Settings',
    closeButton: 'Close',
    progressTitle: "Today's Progress",
    editTargetAria: 'Change daily target',
    editTargetAction: 'Edit target',
    timerRunningBanner: (formattedClock: string) =>
      `Timer running ${formattedClock}`,
    timerPausedBanner: (formattedClock: string) =>
      `Timer paused ${formattedClock}`,
    timerBannerAria: 'Return to timer',
    noTargetTitle: 'No daily target set yet',
    noTargetAction: 'Set daily target',
    targetOf: (current: string, target: string) => `${current} of ${target}`,
    progressZero: (current: string, target: string) =>
      `${current} of ${target}. Ready when you are.`,
    progressPartialNaam: (current: string, target: string) =>
      `${current} of ${target}. Every naam counts.`,
    progressPartialTime: (current: string, target: string) =>
      `${current} of ${target}. Every quiet minute counts.`,
    progressPartialMantra: (current: string, target: string) =>
      `${current} of ${target}. Every mantra counts.`,
    progressComplete: (current: string, target: string) =>
      `${current} of ${target}. Daily target complete.`,
    timeLoggedToday: (formattedDuration: string) =>
      `Time logged today · ${formattedDuration}`,
    weightedTotalLine: (
      totalNaamFormatted: string,
      naamFormatted?: string,
      weightFormatted?: string
    ) =>
      naamFormatted && weightFormatted
        ? `${naamFormatted} × ${weightFormatted} = ${totalNaamFormatted} names`
        : `${totalNaamFormatted} names`,
    firstLogPrompt: {
      title: 'Confirm Daily Target',
      body: (targetLabel: string) =>
        `A calm default of ${targetLabel} is set for you. Keep it or customize it anytime.`,
      defaultLine: (targetLabel: string) => `Daily target: ${targetLabel}`,
      keepDefaultButton: 'Keep default',
      editTargetButton: 'Edit target',
      skipButton: 'Skip',
    },
    logButton: 'Log Naam Jap',
    logMantraButton: 'Log Mantra',
    practiceSlider: {
      naam: 'Naam',
      mantra: 'Mantra',
      ariaLabel: 'Select practice',
    },
    allHiddenCard: {
      title: 'Home practices are paused',
      description:
        'Your saved entries and targets are safe. Enable Naam Log or Mantra Practice in Settings whenever you want to view or log them.',
      openSettingsButton: 'Open Settings',
    },
    stage4Hint: 'Logging opens here in the next stage.',
    breakdownTitle: "Today's Breakdown",
    breakdownEmpty: 'Ready when you are.',
    weekTitle: 'This Week',
    weekdaysMondayFirst: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const,
    weekdaysSundayFirst: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const,
    lifetimeTitle: 'Lifetime Total',
    lifetimeMaalasLabel: 'Maalas',
    lifetimeNaamLabel: 'Naam',
    lifetimeNamesLabel: 'Names',
    lifetimeMantrasLabel: 'Mantras',
    lifetimeTimeLabel: 'Time',
    targetSheet: {
      title: 'Change Daily Target',
      saveButton: 'Save Target',
      cancelButton: 'Cancel',
      multiHelper: 'Everything you log adds toward one daily total.',
      combinedPreview: (formattedTotal: string) =>
        `Combined daily target: ${formattedTotal} naam`,
      methodRows: {
        maala: 'Maala',
        counter: 'Counter',
        time: 'Time',
        metLabel: 'Met',
      },
    },
    unitNames: {
      naam: 'naam',
      chants: 'naam',
      names: 'names',
      mantra: 'mantras',
      maalaSingular: 'maala',
      maalaPlural: 'maalas',
    },
  },
  logging: {
    sheetTitle: 'Log Naam Jap',
    mantraSheetTitle: 'Log Mantra',
    mantraTargetTitle: 'Change Mantra Target',
    editTitle: 'Edit Entry',
    methods: {
      maala: 'Maala',
      counter: 'Counter',
      time: 'Time',
    },
    sourceLabels: {
      tap: 'In-App Tap',
      type: 'Type',
      timer: 'Timer',
    },
    inAppCombinedLabel: 'In-App Naam',
    decreaseValueAria: 'Decrease value',
    increaseValueAria: 'Increase value',
    wheelHoursLabel: 'hr',
    wheelMinutesLabel: 'min',
    mantraMethods: {
      maala: 'Maala',
      counter: 'Mantras',
      time: 'Time',
    },
    mantraTargetUnits: {
      maala: 'Maala',
      naam: 'Mantra',
      time: 'Time',
    },
    valuePlaceholder: '0',
    dateLabel: 'Date',
    today: 'Today',
    yesterday: 'Yesterday',
    pickDate: 'Pick date',
    quickPicksLabel: 'Recent',
    startersLabel: 'Starter',
    repeatLast: (summary: string) => `Repeat last: ${summary}`,
    saveButton: 'Save',
    saveChangesButton: 'Save Changes',
    deleteButton: 'Delete Entry',
    undoButton: 'Undo',
    startTimerLink: 'Want to time it? Start a timer',
    returnToTimerLink: 'Return to your timer',
    loggedToast: (summary: string, dateLabel?: string) =>
      dateLabel ? `Logged ${summary} (${dateLabel}).` : `Logged ${summary}.`,
    breakdownSubtotal: 'Subtotal',
    breakdownTotal: 'Total today',
    breakdownTapHint: 'Tap an entry to edit or remove',
    chantsLabel: (formattedChants: string, _isSingular: boolean) =>
      `${formattedChants} naam`,
  },
  yearHeatmap: {
    title: 'Yearly Activity',
    prevYearAria: 'Previous year',
    nextYearAria: 'Next year',
    weekdays: ['M', 'T', 'W', 'T', 'F', 'S', 'S'] as const,
    levels: {
      0: 'No activity',
      1: 'Some',
      2: 'Target met',
      3: 'Beyond target',
    } as const,
    upcomingLabel: 'Upcoming',
    preEntryLabel: 'Before first log',
    noTargetSet: 'No target set',
    targetLabel: 'Target',
    openCalendarAria: 'Open monthly calendar',
  },
  monthlyCalendar: {
    title: 'Monthly Activity',
    prevMonthAria: 'Previous month',
    nextMonthAria: 'Next month',
    closeAria: 'Close calendar',
    weekdays: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const,
    noEntriesLabel: 'No entries logged on this day.',
    futureLabel: 'Upcoming day',
    addEntryForDate: 'Log for this date',
    totalLabel: 'Total',
  },
  insights: {
    entryButton: 'Insights',
    entryAria: 'Open insights',
    title: 'Insights',
    backAria: 'Back to dashboard',
    emptyMessage: 'Your insights will grow as you log',
    showingUpHeading: 'Sadhana Consistency',
    daysShowedUpLabel: 'Days showed up',
    daysShowedUpSubtitle: 'Daily sadhana dedication',
    currentStreakTag: 'Current Streak',
    activeStreakPill: 'Active Streak',
    longestRunLabel: 'Longest run',
    longestRunSubtitle: 'Personal best achievement',
    allTimeBestTag: 'All-Time Best',
    milestoneMetPill: 'Milestone Met',
    bestStreakRecordedLabel: 'Best streak recorded',
    personalBestHint: 'Personal best',
    daySingular: 'day',
    dayPlural: 'days',
    progressHeading: 'Progress',
    progressUnitSubtitles: {
      maala: 'In maalas',
      naam: 'In naam',
      mantra: 'In mantras',
      time: 'In time',
    },
    periodRangeSeparator: 'to',
    shortWeekdays: {
      Mon: 'Mon',
      Tue: 'Tue',
      Wed: 'Wed',
      Thu: 'Thu',
      Fri: 'Fri',
      Sat: 'Sat',
      Sun: 'Sun',
    } as const,
    shortMonths: {
      Jan: 'Jan',
      Feb: 'Feb',
      Mar: 'Mar',
      Apr: 'Apr',
      May: 'May',
      Jun: 'Jun',
      Jul: 'Jul',
      Aug: 'Aug',
      Sep: 'Sep',
      Oct: 'Oct',
      Nov: 'Nov',
      Dec: 'Dec',
    } as const,
    ranges: {
      week: 'Week',
      month: 'Month',
      year: 'Year',
    },
    prevPeriodAria: 'Previous period',
    nextPeriodAria: 'Next period',
    zeroDash: '–',
    totalsHeading: 'Totals',
    totalsRows: {
      thisWeek: 'This week',
      thisMonth: 'This month',
      thisYear: 'This year',
      allTime: 'All time',
    },
    milestonesHeading: 'Milestones',
    milestonesSubtitle: 'Gentle markers on your journey of remembrance.',
    milestoneDay: (formatted: string, isSingular: boolean) =>
      `${formatted} ${isSingular ? 'Day' : 'Days'}`,
    milestoneToGo: (formatted: string) => `${formatted} to go`,
    sadhanaMilestones: {
      heading: 'Naam Sadhana Milestones',
      subtitle: 'Proposed badge collection for Naam & Mantra Jap.',
      tabAria: 'Select Naam or Mantra milestones',
      tabs: {
        naam: 'Naam Jap',
        mantra: 'Mantra Jap',
      },
      daySingular: 'DAY',
      dayPlural: 'DAYS',
      achieved: 'Achieved',
      locked: 'Locked',
      tiers: {
        1: {
          naamTitle: 'Shubh Aarambh',
          mantraTitle: 'Shubh Aarambh',
          naamDesc: 'A beautiful beginning',
          mantraDesc: 'A beautiful beginning',
        },
        7: {
          naamTitle: 'Naam Premi',
          mantraTitle: 'Mantra Premi',
          naamDesc: 'One who cherishes the Divine Name',
          mantraDesc: 'One who cherishes the Divine Mantra',
        },
        15: {
          naamTitle: 'Naam Abhyasi',
          mantraTitle: 'Mantra Abhyasi',
          naamDesc: 'One developing a regular practice',
          mantraDesc: 'One developing a regular practice',
        },
        30: {
          naamTitle: 'Naam Nishth',
          mantraTitle: 'Mantra Nishth',
          naamDesc: 'Dedicated to the practice of Naam',
          mantraDesc: 'Dedicated to the practice of Mantra',
        },
        60: {
          naamTitle: 'Naam Sadhak',
          mantraTitle: 'Mantra Sadhak',
          naamDesc: 'A practitioner of Naam Sadhana',
          mantraDesc: 'A practitioner of Mantra Sadhana',
        },
        100: {
          naamTitle: 'Naam Anuragi',
          mantraTitle: 'Mantra Anuragi',
          naamDesc: 'One growing in affection for Naam',
          mantraDesc: 'One growing in affection for Mantra',
        },
        200: {
          naamTitle: 'Dridh Sadhak',
          mantraTitle: 'Dridh Sadhak',
          naamDesc: "Firm in one's practice",
          mantraDesc: "Firm in one's practice",
        },
        365: {
          naamTitle: 'Nitya Abhyasi',
          mantraTitle: 'Nitya Abhyasi',
          naamDesc: 'One who practises regularly',
          mantraDesc: 'One who practises regularly',
        },
        500: {
          naamTitle: 'Naam Sevak',
          mantraTitle: 'Mantra Sevak',
          naamDesc: 'One devoted to the service of Naam',
          mantraDesc: 'One devoted to the service of Mantra',
        },
        1000: {
          naamTitle: 'Akhand Abhyasi',
          mantraTitle: 'Akhand Abhyasi',
          naamDesc: 'One whose practice has endured',
          mantraDesc: 'One whose practice has endured',
        },
      } as const,
    },
    filters: {
      all: 'All',
      maala: 'Maala',
      counter: 'Counter',
      inapp: 'In-App Tap',
      time: 'Time',
      typing: 'Type',
      noneSelected: 'None',
      countSelected: (count: number) => `${count} selected`,
      progressGroupAria: 'Filter progress by category',
      totalsGroupAria: 'Filter totals by category',
    },
  },
  naamJap: {
    modes: {
      tap: 'Tap',
      type: 'Type',
      timer: 'Timer',
    },
    modeSwitcherAria: 'Choose Naam Jap mode',
    timer: {
      subModes: {
        stopwatch: 'Stopwatch',
        countdown: 'Timer',
      },
      subModeAria: 'Choose Stopwatch or Countdown Timer',
      states: {
        ready: 'Ready',
        running: 'Running',
        paused: 'Paused',
      },
      startButton: 'Start',
      pauseButton: 'Pause',
      resumeButton: 'Resume',
      finishButton: 'Finish',
      clearButton: 'Clear',
      clearConfirmTitle: 'Clear this timed session without saving?',
      clearConfirmYes: 'Yes, clear',
      clearConfirmCancel: 'Keep',
      clearedStatus: 'Timer session cleared.',
      underMinDuration:
        'Under 30 seconds is not logged yet. Keep going or clear.',
      readyToLogStatus: (formattedMinutes: string) =>
        `Recorded ${formattedMinutes} ready to save.`,
      otherSessionActive: (activeLabel: string) =>
        `A ${activeLabel} session is already in progress.`,
      switchToActiveSession: (activeLabel: string) =>
        `Return to ${activeLabel}`,
      minutesUnit: 'min',
      presetChipLabel: (formattedMinutes: string) => `${formattedMinutes}m`,
      presetTargetChipLabel: (formattedMinutes: string) =>
        `${formattedMinutes}m · Target`,
      durationFieldLabel: 'Minutes',
      decreaseMinutesAria: 'Decrease duration by 5 minutes',
      increaseMinutesAria: 'Increase duration by 5 minutes',
      remainingLabel: 'Remaining',
      extraTimeLabel: 'Extra time',
      countdownCompleteTitle: 'Your time is complete.',
      keepGoingButton: 'Keep going',
      wakeLockLabel: 'Keep screen on while the timer is running',
      wakeLockUnsupported: 'Keep screen on is not supported by this browser.',
      caption:
        'Spend quiet time in remembrance. Every moment offered with devotion counts.',
      completionModal: {
        title: 'Timer Session',
        closeAria: 'Close timer session summary',
        subtitle: 'Session Completed!',
        naamCompletedLabel: 'Naam Completed',
        maalaTab: 'Maala',
        counterTab: 'Counter',
        maalaCaption: (formattedNaam: string) =>
          `Maala (108 each) · ${formattedNaam} Naam`,
        counterCaption: 'Naam count',
        decreaseAria: 'Decrease count',
        increaseAria: 'Increase count',
        saveButton: 'Save Session',
        skipButton: 'Skip',
        undoButton: 'Undo',
        loggedToast: (durationText: string, naamPart: string) =>
          `Logged ${durationText}${naamPart}.`,
      },
    },
    mantraLabel: 'Naam',
    mantraSelectorAria: 'Select naam',
    mantraListAria: 'Available naam',
    weightPerChantLabel: 'Count per naam',
    weightChoiceAria: 'Choose names credited per naam',
    weightPillBadge: (formattedWeight: string) => `${formattedWeight} names`,
    customEditButton: 'Edit',
    tapHint: 'Tap for one naam',
    tapWeightedHint: (formattedWeight: string) => `${formattedWeight} names · 1 naam`,
    chantCountHint: (formattedChants: string, _isSingular: boolean) =>
      `${formattedChants} naam`,
    tapCircleAria: (mantraText: string) => `Chant ${mantraText}`,
    sessionCountLabel: (formattedCount: string) =>
      `${formattedCount} naam this session`,
    nextMalaHeading: 'Progress to next mala',
    malaProgress: (current: string, total: string) => `${current} / ${total}`,
    summary: {
      sessionLabel: 'Session',
      completedLabel: 'Completed',
      currentMaalaLabel: 'Current Maala',
      naamValue: (formattedCount: string) => `${formattedCount} Naam`,
      maalaValue: (formattedCount: string, isSingular: boolean) =>
        `${formattedCount} ${isSingular ? 'Maala' : 'Maalas'}`,
    },
    malaCompleteTitle: 'A mala is complete.',
    malaCompleteCount: (formattedMaalas: string, isSingular: boolean) =>
      `${formattedMaalas} ${isSingular ? 'mala' : 'malas'} in this session`,
    finishButton: 'Finish',
    clearButton: 'Clear this session',
    clearConfirmTitle: (formattedCount: string) =>
      `Remove ${formattedCount} naam from this session?`,
    clearConfirmYes: 'Yes, clear',
    clearConfirmCancel: 'Keep',
    finishedStatus: (formattedCount: string) =>
      `Session saved (${formattedCount} naam).`,
    emptyFinishStatus: 'Ready whenever you wish to begin.',
    clearedStatus: 'Session cleared.',
    caption: 'Chant with devotion. Each mala brings you closer to spiritual peace.',
    typing: {
      hint: 'Start typing. Backspace to correct.',
      twoLineHint: 'Press Enter or Space for the next line.',
      tapToStart: 'Tap here to start typing',
      tapToContinue: 'Tap to continue typing',
      charCounter: (typed: string, total: string) =>
        `${typed} / ${total} characters`,
      inputAria: 'Type the naam text',
      caption: 'Type with devotion. Each mala brings you closer to spiritual peace.',
    },
    stats: {
      gridAria: "Today's Naam Jap summary",
      todayProgressTitle: "Today's progress",
      todayTotalTitle: "Today's total",
      thisSessionTitle: 'This session',
      toNextMalaTitle: 'To next mala',
      toGoLabel: (formattedCount: string) => `${formattedCount} to go`,
      toGoSuffix: 'to go',
    },
    customDialog: {
      title: 'Enter your custom Naam',
      subtitle:
        'One word repeats 6 times. Several words repeat up to 3 times.',
      closeAria: 'Close custom naam dialog',
      inputLabel: 'Custom naam text',
      inputPlaceholder: 'e.g. Om Namah Shivaya',
      counter: (formattedLen: string) =>
        `${formattedLen}/200. Letters and spaces only.`,
      error: 'Letters and spaces only, 1 to 200 characters.',
      previewHeading: 'Screen preview',
      previewEmpty: 'Your screen preview will appear here.',
      previewWorth: (formattedCount: string) =>
        `Worth ${formattedCount} naam per screen`,
      previewWeightedWorth: (
        formattedChants: string,
        formattedNaam: string,
        _isSingular: boolean
      ) =>
        `${formattedChants} naam · ${formattedNaam} names per screen`,
      weightLabel: 'Names per completion',
      weightHint: '1 to 108 names credited each time you finish one naam',
      weightInputAria: 'Names per completion (1 to 108)',
      weightError: 'Enter a whole number between 1 and 108.',
      cancelButton: 'Cancel',
      setButton: 'Set Naam',
    },
  },
  settings: {
    title: 'Settings',
    backAria: 'Go back',
    heroKicker: 'Your Sadhana',
    heroNoTarget: 'Set Daily Target',
    heroDailyTarget: (valueLabel: string) => `Daily Target: ${valueLabel}`,
    heroNaamLine: (naamName: string) => `Naam: ${naamName}`,
    heroEditTargetAction: 'Edit Target',
    backToSettingsAria: 'Back to Settings',
    arrivingSoonBadge: 'arriving soon',
    summaries: {
      practicesNone: 'None enabled',
      remindersOff: 'Off',
      remindersOnPrefix: 'On',
      remindersTargetShort: 'target',
      remindersNudgesShort: 'keep-chanting',
      remindersNoPractices: 'no active reminders',
      screenOnShort: 'Keep screen on',
      screenAutoShort: 'Auto screen sleep',
      pauseShort: (modeLabel: string) => `${modeLabel} pause`,
      guruNotSet: 'Not set',
      supportSubtitle: (version: string) => `Feedback, privacy, terms · ${version}`,
    },
    sections: {
      sadhana: 'Your Sadhana',
      practices: 'Practices',
      reminders: 'Reminders',
      appearance: 'Appearance & Feel',
      timer: 'Timer & Sessions',
      language: 'Language',
      account: 'Account',
      guru: 'Guru',
      support: 'About & Support',
    },
    groups: {
      personalization: 'Personalization',
      practice: 'Practice',
      preferences: 'Preferences',
      accountAndData: 'Account & Data',
      aboutAndSupport: 'About & Support',
    },
    profile: {
      greeting: (name: string) => (name ? `Welcome, ${name}` : 'Welcome'),
      localNote: 'Stored on this device only',
      editAction: 'Edit',
      saveAction: 'Save',
      cancelAction: 'Cancel',
      placeholder: 'Your name',
    },
    dataBackup: {
      title: 'Data / Backup',
      summary: 'Export or import local JSON backup',
      evictionNote:
        'Records stay in browser storage on this device without automatic cloud backup. Clearing browser or app data can erase unsaved entries—export a JSON backup regularly.',
    },
    dailyTargetTitle: 'Daily Target',
    dailyTargetSubtitle: 'Past days preserve their historical target',
    defaultNaamTitle: 'Default Naam',
    practicesSubtitle: 'Choose which practices appear across the app',
    naamJapToggleTitle: 'Naam Jap',
    naamJapToggleSubtitle: 'Tap, Type, Timer & Home progress',
    mantraPracticeToggleTitle: 'Mantra Practice',
    mantraPracticeToggleSubtitle:
      'Track initiated Mantra separately from Naam Jap',
    mantraPracticeUninitiatedNote:
      'Intended for initiated Mantra practice. Your Naam Jap ledger stays completely separate.',
    brahmacharyaToggleTitle: 'Brahmacharya',
    brahmacharyaToggleSubtitle:
      'Track daily self-mastery inside Lifestyle',
    sleepWakeToggleTitle: 'Wake Up',
    sleepWakeToggleSubtitle:
      'Morning anchor inside Lifestyle',
    remindersSection: {
      masterTitle: 'Reminders',
      masterSubtitle: 'Gentle invitations while the app is open',
      masterOffNote:
        'Turn on Reminders above to schedule quiet hours and practice check-ins.',
      allPracticesOffNote:
        'Enable at least one practice above to configure its reminders.',
      quietHoursTitle: 'Quiet hours',
      quietHoursSubtitle: 'Hold reminders during rest hours',
      quietStartLabel: 'Quiet start',
      quietEndLabel: 'Quiet end',
      soundLabel: 'Sound',
      vibrationLabel: 'Vibration',
      vibrationUnsupported: 'Device vibration unsupported in this browser',
      perPracticeHeading: 'Practice reminders',
      naamTargetTitle: 'Naam Jap — Target Reminder',
      naamTargetDescription:
        'One daily check-in at your chosen time. Suppresses for the day once your daily target is met.',
      naamTargetTimeLabel: 'Reminder time',
      naamTargetSuppressedNote:
        'Daily target met today — suppressed until tomorrow.',
      naamTargetArmedNote: (time12: string) =>
        `Scheduled for ${time12} · pauses once today’s target is met.`,
      naamNudgesTitle: 'Naam Jap — Keep-Chanting Nudges',
      naamNudgesDescription:
        'Periodic nudges throughout the day. Continues irrespective of whether your daily target is met.',
      naamNudgesActiveNote:
        'Active regardless of daily target.',
      naamNudgesPausedNote:
        'Paused for today. Resumes automatically tomorrow.',
      naamNudgesIntervalLabel: 'Interval',
      naamNudgesIntervals: {
        '30m': '30m',
        '1h': '1h',
        '2h': '2h',
        custom: 'Custom',
      },
      naamNudgesWindowStartLabel: 'Window start',
      naamNudgesWindowEndLabel: 'Window end',
      naamNudgesCapLabel: 'Daily cap',
      naamNudgesCapValue: (capLabel: string) => `Up to ${capLabel} / day`,
      naamNudgesCapDecreaseAria: 'Decrease daily nudge cap',
      naamNudgesCapIncreaseAria: 'Increase daily nudge cap',
      pauseForTodayButton: 'Pause for today',
      resumeNudgesButton: 'Resume nudges',
      mantraDailyTitle: 'Mantra Practice',
      mantraDailyDescription: 'One calm daily check-in at your chosen time.',
      brahmacharyaDailyTitle: 'Brahmacharya',
      brahmacharyaDailyDescription: 'One quiet daily check-in at your chosen time.',
      wakeUpDailyTitle: 'Wake Up',
      wakeUpDailyDescription:
        'One morning check-in after your wake window (not an alarm).',
      dailyTimeLabel: 'Daily check-in time',
      repeatOnLabel: 'Repeat on',
      weekdaysShort: {
        Mon: 'Mon',
        Tue: 'Tue',
        Wed: 'Wed',
        Thu: 'Thu',
        Fri: 'Fri',
        Sat: 'Sat',
        Sun: 'Sun',
      },
      repeatDaysEmptyNote: 'Select at least one day to schedule reminders.',
      customTitleLabel: 'Custom Notification Title',
      customMessageLabel: 'Custom Notification Message',
      customTitlePlaceholders: {
        naamJap: 'Time for Naam Jap',
        mantra: 'Time for Mantra Practice',
        brahmacharya: 'Brahmacharya check-in',
        wakeUp: 'Morning Wake Up check-in',
      },
      customMessagePlaceholders: {
        naamJap: 'Pause for a quiet moment of remembrance whenever ready.',
        mantra: 'Spend a calm moment with your mantra practice.',
        brahmacharya: 'Stay calm, steady, and mindful today.',
        wakeUp: 'Log your morning wake-up whenever you are ready.',
      },
    },
    themeTitle: 'Theme',
    themeOptions: {
      light: 'Light',
      dark: 'Dark',
      system: 'System',
    },
    weekStartTitle: 'Week Start',
    weekStartOptions: {
      monday: 'Monday',
      sunday: 'Sunday',
    },
    pressAnimationTitle: 'Press animation',
    pressAnimationSubtitle: 'Auto-respects system reduced motion',
    motionOsReducedNote: 'System reduced-motion is active — animations are minimized.',
    alwaysReduceMotionLabel: 'Always reduce motion',
    hapticVibrationTitle: 'Haptic vibration',
    hapticVibrationSubtitle: 'Subtle vibration on taps and completions',
    vibrationUnsupported: 'Device vibration unsupported in this browser',
    soundTitle: 'Sound',
    soundSubtitle: 'Soft chime when timer finishes',
    keepScreenOnTitle: 'Keep Screen On',
    keepScreenOnSubtitle: 'Prevents screen sleep while timer runs',
    keepScreenOnUnsupported: 'Wake Lock not supported in this browser',
    pauseAtEachMalaTitle: 'Pause at each mala',
    pauseAtEachMalaSubtitle: 'Brief pause when 108 beads finish',
    pauseAtEachMalaOptions: {
      off: 'Off',
      short: 'Short',
      long: 'Long',
    },
    timerAutoModalLabel: 'Open completion summary on finish',
    rolloverTitle: 'Midnight Rollover',
    rolloverNote:
      'Daily totals reset cleanly at local midnight (00:00). Past days stay intact.',
    appLanguageTitle: 'App Language',
    appLanguageEnglish: 'English',
    appLanguageHindi: 'हिन्दी (Hindi)',
    appLanguageHindiToast: 'Hindi is arriving soon.',
    accountTitle: 'Account & Backup',
    accountSubtitle: 'Local-only on this device',
    accountSubtitleCloud: 'Optional sync across devices',
    accountArrivingSoonToast: 'Account sync is arriving soon.',
    notificationsHonestNote:
      'Browser notifications run only while this app tab is open (no OS background alarm scheduling).',
    remindersTroubleRow: {
      title: 'Reminders are not working',
      subtitle: 'Battery optimizer & Focus tips',
    },
    remindersNoticeDialog: {
      title: 'Notice about reminders',
      closeAria: 'Close notice about reminders',
      paragraphs: [
        'On Android devices, battery optimizers and background restrictions can delay or silence scheduled reminders. Focus or Do Not Disturb modes on iOS and Android can also hold notifications.',
        'Where your device allows it, consider excluding Bhajan Tracker from battery optimization. When using Bhajan Tracker in a browser, reminders only run while the app tab stays open.',
        'Reminders are gentle invitations, not alarms, and are never guaranteed to wake your device.',
      ] as const,
      dismissButton: 'Got it',
    },
    notificationsUnsupported: 'Notifications not supported in this browser',
    notificationsBlocked: 'Blocked in browser site settings',
    naamJapReminders: {
      title: 'Enable Naam Jap Reminders',
      description: 'Receive gentle reminders for chanting',
      frequencyLabel: 'When should we remind you?',
      frequencies: {
        '30m': 'Every 30m',
        '1h': 'Every Hour',
        '2h': 'Every 2 Hours',
        '3h': 'Every 3 Hours',
        '4h': 'Every 4 Hours',
        custom: 'Custom',
      },
      startTimeLabel: 'Start Time',
      endTimeLabel: 'End Time',
      soundLabel: 'Notification Sound',
      sounds: {
        tune1: 'Tune 1',
        tune2: 'Tune 2',
        tune3: 'Tune 3',
        tune4: 'Tune 4',
        tune5: 'Tune 5',
        silent: 'Silent',
      },
      tryNowButton: 'Try Now',
      tryNowSilentStatus: 'Silent mode selected — no sound played.',
      tryNowPlayedStatus: (soundLabel: string) =>
        `Playing ${soundLabel} preview.`,
    },
    dailyCheckInReminders: {
      title: 'Enable Daily Check-In Reminders',
      description: 'Receive a daily reminder to complete your practices',
      repeatOnLabel: 'Repeat On',
      timeLabel: 'Reminder Time',
      timeHelper: (formatted12h: string) =>
        `Reminder will be sent at ${formatted12h}`,
      notifTitleLabel: 'Notification Title',
      notifMessageLabel: 'Notification Message',
      previewButton: 'Preview Reminder',
      previewNativeNote: 'Browser notification sent.',
      previewInAppFallback: 'Preview shown (browser notifications unavailable or blocked).',
    },
    guruTitle: 'Your Guru (optional)',
    guruNone: 'Not selected',
    guruPrivacyNote: 'Your guru selection stays on this device and is never shared.',
    guruChangeHint: 'Updates reference only without clearing logs.',
    guruOther: 'Other Gurudev',
    guruNotInitiated: 'Not yet initiated',
    feedbackTitle: 'Send Feedback',
    feedbackSubtitle: 'Share suggestions or report a bug',
    feedbackCopied: 'Feedback draft copied to clipboard.',
    feedbackDialog: {
      title: 'Send Feedback',
      subtitle: 'Prepare a quick note with a topic and copy or mail it.',
      closeAria: 'Close feedback dialog',
      topicLabel: 'Topic',
      topicListAria: 'Feedback topic',
      topics: {
        general: 'General feedback',
        bug: 'Bug report',
        feature: 'Feature request',
      },
      messageLabel: 'Your message (optional)',
      messagePlaceholder: 'Share what happened or what would help...',
      draftPreviewLabel: 'Draft preview',
      copyDraftButton: 'Copy draft',
      openMailButton: 'Open mail client',
      mailFallbackNote:
        'No mail app configured? Use Copy draft to paste anywhere.',
    },
    rateTitle: 'Rate This App',
    rateSubtitle: 'Store listing',
    rateArrivingSoonToast: 'Store rating is arriving soon.',
    shareTitle: 'Share Bhajan Tracker',
    shareSubtitle: 'Invite someone gently',
    shareArrivingSoonToast: 'Sharing is arriving soon.',
    privacyPolicyTitle: 'Privacy Policy',
    privacyPolicySummary:
      'Your chants, targets, wake-up logs, Brahmacharya days, and guru preference are stored locally on this device inside browser storage and are never sold or uploaded.',
    readFullPrivacyLink: 'Read full Privacy Policy',
    termsTitle: 'Terms',
    termsSummary:
      'Bhajan Tracker is provided as a calm, personal sadhana companion for local reflection. Browser reminders operate only while the app tab stays open.',
    readFullTermsLink: 'Read full Terms',
    offlineLegalMessage:
      'Full policy requires an internet connection and remains published at https://www.bhajantracker.com.',
    versionTitle: 'Version',
    versionLabel: 'v2.1.0',
    account: {
      localOnlyTitle: 'Local-only mode',
      localOnlyHint:
        'Cloud sync is not active in this build. Your sadhana records stay on this device—use Data / Backup to export a JSON copy.',
      guestTitle: 'Guest (Not signed in)',
      lastSynced: (timeLabel: string) => `Last synced: ${timeLabel}`,
      never: 'Never',
      pendingCount: (count: string) => `${count} pending`,
      resumeButton: 'Resume',
      syncToggleTitle: 'Cloud Sync / Backup',
      syncToggleSubtitle:
        'Opt-in batch sync (foreground, reconnect, debounced, every 5 min)',
      syncEnabledToast: 'Cloud sync enabled.',
      syncPausedToast: 'Cloud sync paused (local-only).',
      signInButton: 'Sign In to Sync',
      syncNowButton: 'Sync Now',
      syncingButton: 'Syncing...',
      signOutButton: 'Sign Out',
      signedOutToast: 'Signed out. Local records remain on this device.',
      syncedSummaryToast: (
        entries: string,
        mantra: string,
        brahmacharya: string,
        wakeUp: string
      ) =>
        `Synced ${entries} naam, ${mantra} mantra, ${brahmacharya} brahmacharya, ${wakeUp} wake-up.`,
      deleteSectionTitle: 'Delete Account & Cloud Data',
      deleteSectionHint:
        'Export a local JSON backup first so you never lose your records.',
      exportBackupButton: 'Export JSON Backup',
      exportFirstButton: 'Export Backup First',
      backupExportedButton: 'Backup Exported',
      backupExportedToast:
        'Backup exported. Please review the warning and acknowledge before deleting.',
      backupExportFailedToast: 'Could not export backup.',
      deleteCloudButton: 'Delete Cloud Data',
      deleteAccountButton: 'Delete Account',
      deleteUnconfiguredToast: 'Cloud sync is not configured in this build.',
      deleteSignInCloudToast: 'Sign in first to delete cloud data.',
      deleteSignInAccountToast: 'Sign in first to delete your account.',
      deleteIrreversibleWarning:
        'Permanent action: this cannot be undone, your data cannot be recovered, and all cloud and account data will be permanently removed everywhere.',
      exportPromptBeforeDelete:
        'You have not exported a backup yet. Please export a local JSON backup first before deleting.',
      acknowledgeIrreversibleLabel:
        'I understand this deletion is permanent, irreversible, and my cloud/account data cannot be recovered.',
      exportRequiredToast: 'Please export a JSON backup before deleting.',
      acknowledgeRequiredToast:
        'Please acknowledge that this deletion is permanent before confirming.',
      deleteCloudFailedToast: 'Could not delete cloud data.',
      deleteCloudSuccessToast:
        'Cloud data cleared and signed out. Ready for local-only use.',
      deleteAccountSuccessToast:
        'Account cloud data deleted and signed out. Ready for local-only use.',
      confirmDeleteCloudButton: 'Confirm Delete Cloud Data',
      confirmDeleteAccountButton: 'Confirm Delete Account',
      cancelButton: 'Cancel',
    },
  },
  lifestyle: {
    title: 'Lifestyle',
    sliderAria: 'Lifestyle practice',
    tabs: {
      brahmacharya: 'Brahmacharya',
      wakeUp: 'Wake Up',
    },
    gatedCard: {
      title: 'Lifestyle Practices',
      description:
        'Enable Brahmacharya or Wake Up in Settings → Your Current Practices whenever you are ready. Any past entries remain safely stored.',
      openSettingsButton: 'Open Settings',
      enableButton: 'Enable Brahmacharya',
      settingsHint: 'You can toggle any practice anytime in Settings → Sadhana & Goals.',
    },
    wakeUp: {
      title: 'Wake Up',
      subtitle: 'A quiet morning anchor for your daily Naam Jap.',
      privacyNote: 'Your wake-up log stays on this device and is never shared.',
      statusAwake: 'Ready whenever you wake up',
      statusLoggedToday: (timeLabel: string) => `Logged today · ${timeLabel}`,
      statusRestingSince: (timeLabel: string) => `Resting since ${timeLabel}`,
      staleSessionPrompt:
        'An earlier rest timer is still open (over 18 hours). You can still tap "I\'m awake" anytime, or clear it below.',
      primaryGoingToRest: 'Going to rest',
      goingToRestSecondary: 'Going to rest',
      primaryImAwake: "I'm awake",
      secondaryLogPast: 'Log past night',
      adjustTimeHeading: 'Adjust time',
      adjustTimeButton: 'Adjust',
      cancelRestButton: 'Clear rest timer',
      sameAsUsualLabel: (time12: string) => `Same as usual (${time12})`,
      sameAsUsualShort: 'Same as usual',
      customTimeButton: 'Custom time',
      nightVigilLabel: 'Night vigil (Ekadashi / jagran)',
      nightVigilHint:
        'Honors a night of practice without treating it as missed rest. Post-midnight times (before 4:00 AM) belong to the night the vigil began.',
      nightVigilBadge: 'Night vigil',
      vigilNightAppliedNote: (dateLabel: string) =>
        `Post-midnight vigil tied to night of ${dateLabel}.`,
      timezoneHint:
        'Clock or time-zone shift noted — a single night’s duration may look unusual.',
      naamJapBridgePrompt: 'Ready for your naam jap?',
      naamJapBridgeButton: 'Open Naam Jap',
      lastNightHeading: 'Last Night',
      lastNightEmpty: 'No wake-up logged yet. Tap above whenever you begin.',
      lastNightNightVigilRest: (wakeLabel: string, restDuration: string) =>
        `Night vigil · woke at ${wakeLabel} · about ${restDuration} of rest`,
      lastNightNightVigilNoRest: (wakeLabel: string) =>
        `Night vigil · morning anchor at ${wakeLabel}`,
      lastNightWokeRest: (wakeLabel: string, restDuration: string) =>
        `Woke at ${wakeLabel} · about ${restDuration} of rest`,
      lastNightWokeNoRest: (wakeLabel: string) => `Woke at ${wakeLabel}`,
      restArrowSummary: (bedLabel: string, wakeLabel: string, restDuration: string) =>
        `${bedLabel} → ${wakeLabel} · ${restDuration}`,
      chartTitle: 'Wake-up times',
      chartRanges: {
        week: 'Week',
        month: 'Month',
        '3months': '3 Months',
      },
      chartPrevPeriodAria: 'Previous period',
      chartNextPeriodAria: 'Next period',
      chartNeedsMoreDaysTitle: 'Needs a few more days',
      chartNeedsMoreDaysBody:
        'Log a couple of mornings to see your wake-up times appear here.',
      chartNoEntriesInPeriod: 'No mornings logged in this period yet.',
      chartTapDotHint: 'Tap a dot for details',
      chartVigilLegend: 'Night vigil',
      editWindowButton: 'Edit window',
      preferredWindowLabel: (start12: string, end12: string) =>
        `Preferred window: ${start12} – ${end12}`,
      reflectionWithSpread: (formattedSpread: string) =>
        `Your wake-up stayed within about ${formattedSpread} this week.`,
      reflectionSteadySame: 'Your wake-up stayed at the same time this week.',
      reflectionSingleDay: 'One morning logged this week. Your rhythm will appear naturally.',
      recentHeading: 'Recent Nights',
      recentEmpty: 'Tap any logged morning here to adjust times or mark a night vigil.',
      wakeOnlyLabel: 'Wake-only log',
      undoButton: 'Undo',
      undoSavedLabel: (dateLabel: string) => `Saved for ${dateLabel}`,
      chips: {
        m15: '15m earlier',
        m30: '30m earlier',
        m60: '60m earlier',
      },
      sheet: {
        logTitle: 'Log Wake-Up',
        editTitle: 'Edit Morning Entry',
        windowTitle: 'Preferred Wake Window',
        windowHint: 'A soft morning anchor band — never a strict deadline.',
        windowStartLabel: 'Window start',
        windowEndLabel: 'Window end',
        windowSaveButton: 'Save Window',
        dateLabel: 'Wake-up date',
        todayChip: 'Today',
        yesterdayChip: 'Yesterday',
        pickDateChip: 'Pick date',
        wakeTimeLabel: 'Wake-up time',
        bedTimeLabel: 'Bedtime (optional)',
        bedTimeSkipHint: 'Leave blank for a wake-only log, or add an optional bedtime.',
        useSuggestedBedTime: (time12: string) => `Suggest ${time12}`,
        setBedTimeButton: 'Add bedtime',
        clearBedTime: 'Skip bedtime',
        extremeDurationTitle: 'Does this look right?',
        extremeDurationBody: (formattedDuration: string) =>
          `Calculated rest is about ${formattedDuration}. Traveling across time zones or clock changes can also make one night look unusual — save as entered or adjust above.`,
        extremeConfirmSave: 'Yes, save this',
        saveButton: 'Save Entry',
        deleteButton: 'Remove entry',
        cancelButton: 'Cancel',
      },
    },
    brahmacharya: {
      heroKicker: 'Brahmacharya',
      daySingular: 'day strong',
      dayPlural: 'days strong',
      zeroCopy: 'Fresh start today — hold a little more',
      loggedTodayCopy: 'Today is honored. Stay calm and steady.',
      ongoingCopy: 'Calm momentum continues. Log today when ready.',
      stageLabel: (stageName: string, range: string) =>
        range === '0' ? stageName : `${stageName} (${range} days)`,
      bestStreakLabel: (formattedCount: string, isSingular: boolean) =>
        `Best: ${formattedCount} ${isSingular ? 'day' : 'days'}`,
      logTodayButton: 'Log Today',
      loggedTodayButton: 'Logged Today',
      heatmapTitle: 'Yearly Practice',
      legendNotCompleted: 'Not completed',
      legendCompleted: 'Completed',
      openCalendarAria: 'Open calendar to backdate days',
      calendarTitle: 'Backdate Brahmacharya Days',
      calendarHint: 'Tap any day up to today to mark or unmark completion.',
      completedLabel: 'Completed',
      notCompletedLabel: 'Not completed',
      upcomingLabel: 'Upcoming',
      monthlyChartTitle: 'Completions / Month',
      monthlyChartHint: 'Tap or hover a month to view completed days',
      monthlyChartTooltip: (
        monthYear: string,
        formattedCount: string,
        isSingular: boolean
      ) =>
        `${monthYear} · ${formattedCount} ${isSingular ? 'day' : 'days'} completed`,
      progressHeading: 'Progress',
      progressYearRangeLabel: (startYear: number, endYear: number) =>
        `${startYear} – ${endYear}`,
      totalsHeading: 'Totals',
      totalsThisWeek: 'This Week',
      totalsAll: 'All',
      dayUnitSingular: 'day',
      dayUnitPlural: 'days',
      badgeDaySingular: 'DAY',
      badgeDayPlural: 'DAYS',
      badgeAchieved: 'Achieved',
      badgeLocked: 'Locked',
      milestonesHeading: 'The Path of Sanyam',
      milestonesSubtitle: 'Calm markers along your Brahmacharya journey.',
      heroAlt: 'Brahmacharya devotional meditation illustration',
      freshStartTierName: 'Fresh start',
      milestoneDaysToTier: (
        daysFormatted: string,
        isSingular: boolean,
        tierName: string
      ) => `${daysFormatted} ${isSingular ? 'day' : 'days'} to ${tierName}`,
      milestoneAttained: (tierName: string) => `${tierName} attained`,
      milestoneFractionRight: (
        currentFormatted: string,
        nextFormatted: string
      ) => `${currentFormatted} / ${nextFormatted} days`,
      milestoneMaxRight: (daysFormatted: string) => `${daysFormatted} days`,
      weekBucketLabels: {
        W1: 'W1',
        W2: 'W2',
        W3: 'W3',
        W4: 'W4',
        'W4+': 'W4+',
        'Week 1': 'Week 1',
        'Week 2': 'Week 2',
        'Week 3': 'Week 3',
        'Week 4': 'Week 4',
        'Week 4+': 'Week 4+',
      } as const,
      tiers: {
        1: {
          title: 'Prarambh',
          supportingLine: 'The first quiet step is taken.',
        },
        7: {
          title: 'Sankalpi',
          supportingLine: 'Your resolve is taking root.',
        },
        15: {
          title: 'Nishthavan',
          supportingLine: 'Steadiness grows with each day.',
        },
        30: {
          title: 'Sanyami',
          supportingLine: 'Calm self-mastery in daily rhythm.',
        },
        60: {
          title: 'Sadhak',
          supportingLine: 'Devotion and discipline move together.',
        },
        100: {
          title: 'Dridh Sankalpi',
          supportingLine: 'A hundred days of firm intention.',
        },
        200: {
          title: 'Sthir Chitta',
          supportingLine: 'The mind settles into stillness.',
        },
        365: {
          title: 'Niyam Nishth',
          supportingLine: 'A full year of faithful practice.',
        },
        500: {
          title: 'Atma Sanyami',
          supportingLine: 'Deep inner poise guides your days.',
        },
        1000: {
          title: 'Akhand Sadhak',
          supportingLine: 'Unbroken light on the path of sanyam.',
        },
      } as const,
    },
  },
} as const;

export const EN = STRINGS;
export type StringsDictionary = typeof EN;
export type AppLocale = 'en' | 'hi';

type DeepPartial<T> = {
  [K in keyof T]?: T[K] extends (...args: never[]) => unknown
    ? T[K]
    : T[K] extends readonly unknown[]
      ? readonly unknown[]
      : T[K] extends object
        ? DeepPartial<T[K]>
        : string;
};

export const HI: DeepPartial<StringsDictionary> = {
  splash: {
    tagline: 'Harer Nāmaiva Kevalam',
  },
  auth: {
    tagline: 'आपकी साधना। श्रद्धा के साथ।',
    languageToggleAria: 'भाषा चुनें',
    continueWithGoogle: 'Google से जारी रखें',
    continueWithEmail: 'ईमेल से जारी रखें',
    orDivider: 'या',
    continueAsGuest: 'अतिथि के रूप में जारी रखें',
    localOnlyNote: 'आपकी साधना केवल इसी डिवाइस पर सुरक्षित रहती है',
    localModeNotice:
      'इस डिवाइस पर केवल स्थानीय मोड सक्रिय है। अपनी साधना शुरू करने के लिए अतिथि के रूप में जारी रखें।',
    termsNotice: 'जारी रखकर, आप हमारी शर्तों और गोपनीयता नीति से सहमत होते हैं',
    termsNoticePrefix: 'जारी रखकर, आप हमारी ',
    termsLinkLabel: 'शर्तों',
    termsNoticeConjunction: ' और ',
    privacyLinkLabel: 'गोपनीयता नीति',
    termsNoticeSuffix: ' से सहमत होते हैं',
    offlineLegalMessage:
      'पूरी नीति देखने के लिए इंटरनेट कनेक्शन आवश्यक है। यह https://www.bhajantracker.com पर उपलब्ध है।',
    signInTab: 'साइन इन',
    signUpTab: 'साइन अप',
    resetTab: 'रीसेट',
    emailPlaceholder: 'ईमेल पता',
    passwordPlaceholder: 'पासवर्ड (कम से कम 6 अक्षर)',
    pleaseWait: 'कृपया प्रतीक्षा करें...',
    signInButton: 'साइन इन करें',
    createAccountButton: 'खाता बनाएं',
    sendResetLinkButton: 'रीसेट लिंक भेजें',
    backToOptions: 'विकल्पों पर लौटें',
    enterEmailError: 'कृपया अपना ईमेल पता दर्ज करें।',
    passwordLengthError: 'पासवर्ड कम से कम 6 अक्षरों का होना चाहिए।',
    resetEmailSent: 'पासवर्ड रीसेट ईमेल भेज दिया गया है। कृपया अपना इनबॉक्स देखें।',
    signupCheckInbox:
      'खाता बन गया है। यदि ईमेल पुष्टि आवश्यक हो, तो साइन इन से पहले अपना इनबॉक्स देखें।',
  },
  languageScreen: {
    title: 'अपनी भाषा चुनें',
    subtitle: 'आप इसे कभी भी सेटिंग्स में बदल सकते हैं',
    englishTitle: 'English',
    englishSubtitle: 'अंग्रेज़ी में जारी रखें',
    hindiTitle: 'हिंदी',
    hindiSubtitle: 'हिंदी में जारी रखें',
    lightModeAria: 'लाइट मोड',
    darkModeAria: 'डार्क मोड',
    brandFooter: 'Bhajan Tracker',
  },
  onboarding1: {
    welcomeHeading: '{brand} में आपका स्वागत है',
    subtitle: 'आइए आपकी दैनिक साधना और नाम जप यात्रा को सहज बनाएं',
    question: 'क्या आपने गुरु दीक्षा ली है?',
    searchPlaceholder: 'गुरुदेव खोजें...',
    otherGuruTitle: 'अन्य गुरुदेव',
    otherGuruSubtitle: 'अन्य आध्यात्मिक गुरु',
    otherGuruNamePlaceholder: 'अपने गुरुदेव का नाम लिखें',
    otherGuruNameError: '* आगे बढ़ने के लिए कृपया गुरुदेव का नाम लिखें',
    otherGuruSampradayaPlaceholder: 'संप्रदाय (वैकल्पिक)',
    notInitiatedTitle: 'अभी दीक्षित नहीं',
    notInitiatedSubtitle: 'मैं अपना आध्यात्मिक मार्ग खोज रहा हूँ',
    continueButton: 'आगे बढ़ें',
  },
  onboardingFeatures: {
    title: 'अपनी साधना चुनें',
    subtitle: 'चुनें कि आप Bhajan Tracker के किन अंगों से शुरुआत करना चाहते हैं।',
    options: [
      {
        id: 'naamJap',
        title: 'नाम जप',
        subtitle: 'दैनिक जप, टैप, टाइपिंग और टाइमर',
      },
      {
        id: 'mantra',
        title: 'मंत्र साधना',
        subtitle: 'दीक्षित मंत्र की अलग और सुरक्षित गिनती',
      },
      {
        id: 'brahmacharya',
        title: 'ब्रह्मचर्य',
        subtitle: 'लाइफ़स्टाइल में शांत दैनिक संयम अभ्यास',
      },
      {
        id: 'wakeUp',
        title: 'प्रातः जागरण',
        subtitle: 'लाइफ़स्टाइल में शांत प्रातःकालीन अभ्यास',
      },
    ],
    validationHint: 'आगे बढ़ने के लिए कम से कम 1 साधना चुनें।',
    privacyNote: 'आपकी पसंद केवल इसी डिवाइस पर रहती है और सेटिंग्स में कभी भी बदली जा सकती है।',
    continueButton: 'आगे बढ़ें',
  },
  onboarding3: {
    title: 'अपना दैनिक लक्ष्य तय करें',
    subtitle: 'अपने दैनिक अभ्यास के लिए एक शांत और सहज लक्ष्य चुनें।',
    units: {
      naam: 'नाम',
      maala: 'माला',
      time: 'समय',
    },
    inputPlaceholder: 'अपना दैनिक लक्ष्य लिखें',
    conversionMaala: (
      maalasFormatted: string,
      naamFormatted: string,
      isSingular: boolean,
      unitWord: string = 'नाम'
    ) => `${maalasFormatted} ${isSingular ? 'माला' : 'मालाएं'} = ${naamFormatted} ${unitWord}`,
    conversionNaam: (
      naamFormatted: string,
      maalasFormatted: string,
      isSingular: boolean,
      unitWord: string = 'नाम'
    ) => `${naamFormatted} ${unitWord} = ${maalasFormatted} ${isSingular ? 'माला' : 'मालाएं'}`,
    conversionWeightedCounter: (
      countFormatted: string,
      weightFormatted: string,
      totalNaamFormatted: string,
      maalasFormatted: string,
      isMaalaSingular: boolean,
      unitWord: string = 'नाम',
      _isCountSingular: boolean = false
    ) =>
      `${countFormatted} जप = ${maalasFormatted} ${isMaalaSingular ? 'माला' : 'मालाएं'} · ${countFormatted} × ${weightFormatted} = ${totalNaamFormatted} कुल ${unitWord}`,
    conversionWeightedMaala: (
      maalasFormatted: string,
      chantsFormatted: string,
      weightFormatted: string,
      totalNaamFormatted: string,
      isMaalaSingular: boolean = false,
      unitWord: string = 'नाम'
    ) =>
      `${maalasFormatted} ${isMaalaSingular ? 'माला' : 'मालाएं'} = ${chantsFormatted} जप · ${chantsFormatted} × ${weightFormatted} = ${totalNaamFormatted} कुल ${unitWord}`,
    conversionTime: (durationFormatted: string) =>
      `दैनिक समय लक्ष्य: ${durationFormatted}`,
    changeAnytime: 'आप इसे कभी भी बदल सकते हैं।',
  },
  home: {
    brandFirst: 'Bhajan',
    brandSecond: 'Tracker',
    settingsLabel: 'सेटिंग्स खोलें',
    navHome: 'होम',
    navNaamJap: 'नाम जप',
    navLifestyle: 'लाइफ़स्टाइल',
    closeButton: 'बंद करें',
    progressTitle: 'आज की प्रगति',
    editTargetAria: 'दैनिक लक्ष्य बदलें',
    editTargetAction: 'लक्ष्य बदलें',
    timerRunningBanner: (formattedClock: string) =>
      `टाइमर चल रहा है ${formattedClock}`,
    timerPausedBanner: (formattedClock: string) =>
      `टाइमर रुका है ${formattedClock}`,
    timerBannerAria: 'टाइमर पर वापस जाएं',
    noTargetTitle: 'अभी कोई दैनिक लक्ष्य तय नहीं है',
    noTargetAction: 'दैनिक लक्ष्य तय करें',
    targetOf: (current: string, target: string) => `${target} में से ${current}`,
    progressZero: (current: string, target: string) =>
      `${current} / ${target}। जब आप तैयार हों, शुरुआत करें।`,
    progressPartialNaam: (current: string, target: string) =>
      `${current} / ${target}। हर नाम स्मरण सार्थक है।`,
    progressPartialTime: (current: string, target: string) =>
      `${current} / ${target}। हर शांत क्षण सार्थक है।`,
    progressPartialMantra: (current: string, target: string) =>
      `${current} / ${target}। हर मंत्र स्मरण सार्थक है।`,
    progressComplete: (current: string, target: string) =>
      `${current} / ${target}। आज का लक्ष्य पूर्ण हुआ।`,
    timeLoggedToday: (formattedDuration: string) =>
      `आज का दर्ज समय · ${formattedDuration}`,
    weightedTotalLine: (totalNaamFormatted: string) =>
      `• ${totalNaamFormatted} कुल नाम`,
    logButton: 'नाम जप दर्ज करें',
    logMantraButton: 'मंत्र दर्ज करें',
    practiceSlider: {
      naam: 'नाम',
      mantra: 'मंत्र',
      ariaLabel: 'साधना चुनें',
    },
    allHiddenCard: {
      title: 'होम साधना अभी विराम पर है',
      description:
        'आपके सहेजे गए रिकॉर्ड और लक्ष्य सुरक्षित हैं। जब चाहें, सेटिंग्स में नाम जप या मंत्र साधना फिर से चालू करें।',
      openSettingsButton: 'सेटिंग्स खोलें',
    },
    breakdownTitle: 'आज का विवरण',
    breakdownEmpty: 'जब आप तैयार हों, शुरुआत करें।',
    weekTitle: 'इस सप्ताह',
    weekdaysMondayFirst: ['सोम', 'मंगल', 'बुध', 'गुरु', 'शुक्र', 'शनि', 'रवि'] as const,
    weekdaysSundayFirst: ['रवि', 'सोम', 'मंगल', 'बुध', 'गुरु', 'शुक्र', 'शनि'] as const,
    lifetimeTitle: 'कुल साधना',
    lifetimeMaalasLabel: 'मालाएं',
    lifetimeNaamLabel: 'नाम',
    lifetimeMantrasLabel: 'मंत्र',
    lifetimeTimeLabel: 'समय',
    targetSheet: {
      title: 'दैनिक लक्ष्य बदलें',
      saveButton: 'लक्ष्य सहेजें',
      cancelButton: 'रद्द करें',
    },
    unitNames: {
      naam: 'नाम',
      chants: 'जप',
      mantra: 'मंत्र',
      maalaSingular: 'माला',
      maalaPlural: 'मालाएं',
    },
  },
  logging: {
    sheetTitle: 'नाम जप दर्ज करें',
    mantraSheetTitle: 'मंत्र दर्ज करें',
    mantraTargetTitle: 'मंत्र लक्ष्य बदलें',
    editTitle: 'रिकॉर्ड संपादित करें',
    methods: {
      maala: 'माला',
      counter: 'गिनती',
      time: 'समय',
    },
    sourceLabels: {
      tap: 'ऐप टैप',
      type: 'टाइप',
      timer: 'टाइमर',
    },
    inAppCombinedLabel: 'ऐप में नाम',
    decreaseValueAria: 'मान घटाएं',
    increaseValueAria: 'मान बढ़ाएं',
    wheelHoursLabel: 'घं',
    wheelMinutesLabel: 'मि',
    mantraMethods: {
      maala: 'माला',
      counter: 'मंत्र',
      time: 'समय',
    },
    mantraTargetUnits: {
      maala: 'माला',
      naam: 'मंत्र',
      time: 'समय',
    },
    dateLabel: 'दिनांक',
    today: 'आज',
    yesterday: 'कल',
    pickDate: 'दिनांक चुनें',
    quickPicksLabel: 'हाल के',
    startersLabel: 'सुझाव',
    repeatLast: (summary: string) => `पिछला दोहराएं: ${summary}`,
    saveButton: 'सहेजें',
    saveChangesButton: 'बदलाव सहेजें',
    deleteButton: 'रिकॉर्ड हटाएं',
    undoButton: 'पूर्ववत करें',
    startTimerLink: 'समय गिनना चाहें? टाइमर शुरू करें',
    returnToTimerLink: 'अपने टाइमर पर लौटें',
    loggedToast: (summary: string, dateLabel?: string) =>
      dateLabel ? `${summary} (${dateLabel}) दर्ज हुआ।` : `${summary} दर्ज हुआ।`,
    breakdownSubtotal: 'उप-योग',
    breakdownTotal: 'आज का कुल',
    breakdownTapHint: 'संपादित करने या हटाने के लिए टैप करें',
    chantsLabel: (formattedChants: string, isSingular: boolean) =>
      `${formattedChants} ${isSingular ? 'जप' : 'जप'}`,
  },
  yearHeatmap: {
    title: 'वार्षिक गतिविधि',
    prevYearAria: 'पिछला वर्ष',
    nextYearAria: 'अगला वर्ष',
    weekdays: ['सो', 'मं', 'बु', 'गु', 'शु', 'श', 'र'] as const,
    levels: {
      0: 'कोई गतिविधि नहीं',
      1: 'कुछ अभ्यास',
      2: 'लक्ष्य पूर्ण',
      3: 'लक्ष्य से अधिक',
    } as const,
    upcomingLabel: 'आगामी',
    preEntryLabel: 'पहले लॉग से पूर्व',
    noTargetSet: 'लक्ष्य तय नहीं',
    targetLabel: 'लक्ष्य',
    openCalendarAria: 'मासिक कैलेंडर खोलें',
  },
  monthlyCalendar: {
    title: 'मासिक गतिविधि',
    prevMonthAria: 'पिछला माह',
    nextMonthAria: 'अगला माह',
    closeAria: 'कैलेंडर बंद करें',
    weekdays: ['रवि', 'सोम', 'मंगल', 'बुध', 'गुरु', 'शुक्र', 'शनि'] as const,
    noEntriesLabel: 'इस दिन कोई रिकॉर्ड दर्ज नहीं है।',
    futureLabel: 'आगामी दिन',
    addEntryForDate: 'इस तिथि के लिए दर्ज करें',
    totalLabel: 'कुल',
  },
  insights: {
    entryButton: 'अंतर्दृष्टि',
    entryAria: 'अंतर्दृष्टि खोलें',
    title: 'अंतर्दृष्टि',
    backAria: 'होम पर वापस जाएं',
    emptyMessage: 'जैसे-जैसे आप दर्ज करेंगे, आपकी अंतर्दृष्टि विकसित होगी',
    showingUpHeading: 'साधना निरंतरता',
    daysShowedUpLabel: 'उपस्थिति के दिन',
    daysShowedUpSubtitle: 'दैनिक साधना समर्पण',
    currentStreakTag: 'वर्तमान क्रम',
    activeStreakPill: 'सक्रिय क्रम',
    longestRunLabel: 'सबसे लंबा क्रम',
    longestRunSubtitle: 'व्यक्तिगत सर्वश्रेष्ठ उपलब्धि',
    allTimeBestTag: 'अब तक सर्वश्रेष्ठ',
    milestoneMetPill: 'पड़ाव पूर्ण',
    bestStreakRecordedLabel: 'सर्वश्रेष्ठ दर्ज क्रम',
    personalBestHint: 'व्यक्तिगत सर्वश्रेष्ठ',
    daySingular: 'दिन',
    dayPlural: 'दिन',
    progressHeading: 'प्रगति',
    progressUnitSubtitles: {
      maala: 'माला में',
      naam: 'नाम में',
      mantra: 'मंत्र में',
      time: 'समय में',
    },
    periodRangeSeparator: 'से',
    shortWeekdays: {
      Mon: 'सोम',
      Tue: 'मंगल',
      Wed: 'बुध',
      Thu: 'गुरु',
      Fri: 'शुक्र',
      Sat: 'शनि',
      Sun: 'रवि',
    } as const,
    shortMonths: {
      Jan: 'जन',
      Feb: 'फ़र',
      Mar: 'मार्च',
      Apr: 'अप्रै',
      May: 'मई',
      Jun: 'जून',
      Jul: 'जुला',
      Aug: 'अग',
      Sep: 'सितं',
      Oct: 'अक्टू',
      Nov: 'नवं',
      Dec: 'दिसं',
    } as const,
    ranges: {
      week: 'सप्ताह',
      month: 'माह',
      year: 'वर्ष',
    },
    prevPeriodAria: 'पिछली अवधि',
    nextPeriodAria: 'अगली अवधि',
    zeroDash: '–',
    totalsHeading: 'कुल योग',
    totalsRows: {
      thisWeek: 'इस सप्ताह',
      thisMonth: 'इस माह',
      thisYear: 'इस वर्ष',
      allTime: 'अब तक कुल',
    },
    milestonesHeading: 'पड़ाव',
    milestonesSubtitle: 'आपकी नाम स्मरण यात्रा के शांत पड़ाव।',
    milestoneDay: (formatted: string, isSingular: boolean) =>
      `${formatted} ${isSingular ? 'दिन' : 'दिन'}`,
    milestoneToGo: (formatted: string) => `${formatted} शेष`,
    sadhanaMilestones: {
      heading: 'नाम साधना पड़ाव',
      subtitle: 'नाम और मंत्र जप के लिए साधना सम्मान चिह्न।',
      tabAria: 'नाम या मंत्र पड़ाव चुनें',
      tabs: {
        naam: 'नाम जप',
        mantra: 'मंत्र जप',
      },
      daySingular: 'दिन',
      dayPlural: 'दिन',
      achieved: 'पूर्ण',
      locked: 'शेष',
      tiers: {
        1: {
          naamTitle: 'शुभ आरंभ',
          mantraTitle: 'शुभ आरंभ',
          naamDesc: 'एक सुंदर और पावन शुरुआत',
          mantraDesc: 'एक सुंदर और पावन शुरुआत',
        },
        7: {
          naamTitle: 'नाम प्रेमी',
          mantraTitle: 'मंत्र प्रेमी',
          naamDesc: 'भगवन्नाम से अनुराग रखने वाले',
          mantraDesc: 'पावन मंत्र से अनुराग रखने वाले',
        },
        15: {
          naamTitle: 'नाम अभ्यासी',
          mantraTitle: 'मंत्र अभ्यासी',
          naamDesc: 'नियमित अभ्यास विकसित करते हुए',
          mantraDesc: 'नियमित अभ्यास विकसित करते हुए',
        },
        30: {
          naamTitle: 'नाम निष्ठ',
          mantraTitle: 'मंत्र निष्ठ',
          naamDesc: 'नाम साधना के प्रति समर्पित',
          mantraDesc: 'मंत्र साधना के प्रति समर्पित',
        },
        60: {
          naamTitle: 'नाम साधक',
          mantraTitle: 'मंत्र साधक',
          naamDesc: 'नाम साधना के नियमित पथिक',
          mantraDesc: 'मंत्र साधना के नियमित पथिक',
        },
        100: {
          naamTitle: 'नाम अनुरागी',
          mantraTitle: 'मंत्र अनुरागी',
          naamDesc: 'नाम में बढ़ती प्रीति और निष्ठा',
          mantraDesc: 'मंत्र में बढ़ती प्रीति और निष्ठा',
        },
        200: {
          naamTitle: 'दृढ़ साधक',
          mantraTitle: 'दृढ़ साधक',
          naamDesc: 'अपने अभ्यास में अडिग और स्थिर',
          mantraDesc: 'अपने अभ्यास में अडिग और स्थिर',
        },
        365: {
          naamTitle: 'नित्य अभ्यासी',
          mantraTitle: 'नित्य अभ्यासी',
          naamDesc: 'नित्य नियम से साधना करने वाले',
          mantraDesc: 'नित्य नियम से साधना करने वाले',
        },
        500: {
          naamTitle: 'नाम सेवक',
          mantraTitle: 'मंत्र सेवक',
          naamDesc: 'नाम सेवा में समर्पित जीवन',
          mantraDesc: 'मंत्र सेवा में समर्पित जीवन',
        },
        1000: {
          naamTitle: 'अखंड अभ्यासी',
          mantraTitle: 'अखंड अभ्यासी',
          naamDesc: 'जिनका अभ्यास अटूट और चिरस्थायी रहा',
          mantraDesc: 'जिनका अभ्यास अटूट और चिरस्थायी रहा',
        },
      } as const,
    },
    filters: {
      all: 'सभी',
      maala: 'माला',
      counter: 'गिनती',
      inapp: 'ऐप टैप',
      time: 'समय',
      typing: 'टाइप',
      noneSelected: 'कोई नहीं',
      countSelected: (count: number) => `${count} चयनित`,
      progressGroupAria: 'प्रगति को श्रेणी से फ़िल्टर करें',
      totalsGroupAria: 'कुल योग को श्रेणी से फ़िल्टर करें',
    },
  },
  naamJap: {
    modes: {
      tap: 'टैप',
      type: 'टाइप',
      timer: 'टाइमर',
    },
    modeSwitcherAria: 'नाम जप तरीका चुनें',
    timer: {
      subModes: {
        stopwatch: 'स्टॉपवॉच',
        countdown: 'टाइमर',
      },
      subModeAria: 'स्टॉपवॉच या काउंटडाउन टाइमर चुनें',
      states: {
        ready: 'तैयार',
        running: 'चल रहा है',
        paused: 'रुका हुआ',
      },
      startButton: 'शुरू करें',
      pauseButton: 'रोकें',
      resumeButton: 'जारी रखें',
      finishButton: 'पूर्ण करें',
      clearButton: 'साफ़ करें',
      clearConfirmTitle: 'बिना सहेजे इस टाइमर सत्र को साफ़ करें?',
      clearConfirmYes: 'हाँ, साफ़ करें',
      clearConfirmCancel: 'रहने दें',
      clearedStatus: 'टाइमर सत्र साफ़ किया गया।',
      underMinDuration:
        '30 सेकंड से कम अभी दर्ज नहीं होता। जारी रखें या साफ़ करें।',
      readyToLogStatus: (formattedMinutes: string) =>
        `${formattedMinutes} सहेजने के लिए तैयार हैं।`,
      otherSessionActive: (activeLabel: string) =>
        `एक ${activeLabel} सत्र पहले से चल रहा है।`,
      switchToActiveSession: (activeLabel: string) =>
        `${activeLabel} पर लौटें`,
      minutesUnit: 'मि.',
      presetChipLabel: (formattedMinutes: string) => `${formattedMinutes} मि.`,
      presetTargetChipLabel: (formattedMinutes: string) =>
        `${formattedMinutes} मि. · लक्ष्य`,
      durationFieldLabel: 'मिनट',
      decreaseMinutesAria: '5 मिनट घटाएं',
      increaseMinutesAria: '5 मिनट बढ़ाएं',
      remainingLabel: 'शेष',
      extraTimeLabel: 'अतिरिक्त समय',
      countdownCompleteTitle: 'आपका निर्धारित समय पूर्ण हुआ।',
      keepGoingButton: 'जारी रखें',
      wakeLockLabel: 'टाइमर चलते समय स्क्रीन चालू रखें',
      wakeLockUnsupported: 'इस ब्राउज़र में स्क्रीन चालू रखना समर्थित नहीं है।',
      caption:
        'स्मरण में शांत समय बिताएं। श्रद्धा से समर्पित हर क्षण सार्थक है।',
      completionModal: {
        title: 'टाइमर सत्र',
        closeAria: 'टाइमर सत्र सारांश बंद करें',
        subtitle: 'सत्र पूर्ण हुआ!',
        naamCompletedLabel: 'पूर्ण हुए नाम',
        maalaTab: 'माला',
        counterTab: 'गिनती',
        maalaCaption: (formattedNaam: string) =>
          `माला (प्रत्येक 108) · ${formattedNaam} नाम`,
        counterCaption: 'नाम संख्या',
        decreaseAria: 'संख्या घटाएं',
        increaseAria: 'संख्या बढ़ाएं',
        saveButton: 'सत्र सहेजें',
        undoButton: 'पूर्ववत करें',
        loggedToast: (durationText: string, naamPart: string) =>
          `${durationText}${naamPart} दर्ज हुआ।`,
      },
    },
    mantraLabel: 'नाम',
    mantraSelectorAria: 'नाम चुनें',
    mantraListAria: 'उपलब्ध नाम',
    weightPerChantLabel: 'प्रति जप गिनती',
    weightChoiceAria: 'प्रति जप मिलने वाले नाम चुनें',
    weightPillBadge: (formattedWeight: string) => `${formattedWeight} नाम`,
    customEditButton: 'बदलें',
    tapHint: 'एक नाम जपने के लिए टैप करें',
    tapWeightedHint: (formattedWeight: string) => `${formattedWeight} naam · 1 chant`,
    chantCountHint: (formattedChants: string, _isSingular: boolean) =>
      `${formattedChants} जप`,
    tapCircleAria: (mantraText: string) => `${mantraText} जपें`,
    sessionCountLabel: (formattedCount: string) =>
      `इस सत्र में ${formattedCount} नाम`,
    nextMalaHeading: 'अगली माला की ओर प्रगति',
    malaProgress: (current: string, total: string) => `${current} / ${total}`,
    summary: {
      sessionLabel: 'सत्र',
      completedLabel: 'पूर्ण',
      currentMaalaLabel: 'वर्तमान माला',
      naamValue: (formattedCount: string) => `${formattedCount} नाम`,
      maalaValue: (formattedCount: string, isSingular: boolean) =>
        `${formattedCount} ${isSingular ? 'माला' : 'मालाएं'}`,
    },
    malaCompleteTitle: 'एक माला पूर्ण हुई।',
    malaCompleteCount: (formattedMaalas: string, isSingular: boolean) =>
      `इस सत्र में ${formattedMaalas} ${isSingular ? 'माला' : 'मालाएं'}`,
    finishButton: 'पूर्ण करें',
    clearButton: 'यह सत्र साफ़ करें',
    clearConfirmTitle: (formattedCount: string) =>
      `इस सत्र से ${formattedCount} नाम हटाएं?`,
    clearConfirmYes: 'हाँ, हटाएं',
    clearConfirmCancel: 'रहने दें',
    finishedStatus: (formattedCount: string) =>
      `सत्र सहेजा गया (${formattedCount} नाम)।`,
    emptyFinishStatus: 'जब भी आप प्रारंभ करना चाहें, तैयार है।',
    clearedStatus: 'सत्र साफ़ किया गया।',
    caption: 'श्रद्धा से जप करें। हर माला आपको आंतरिक शांति के करीब ले जाती है।',
    typing: {
      hint: 'टाइप करना शुरू करें। सुधार के लिए Backspace दबाएं।',
      twoLineHint: 'अगली पंक्ति के लिए Enter या Space दबाएं।',
      tapToStart: 'टाइप करने के लिए यहाँ टैप करें',
      tapToContinue: 'टाइप जारी रखने के लिए टैप करें',
      charCounter: (typed: string, total: string) =>
        `${typed} / ${total} अक्षर`,
      inputAria: 'नाम पाठ टाइप करें',
      caption: 'श्रद्धा से टाइप करें। हर माला आपको आंतरिक शांति के करीब ले जाती है।',
    },
    stats: {
      gridAria: 'आज का नाम जप सारांश',
      todayProgressTitle: 'आज की प्रगति',
      todayTotalTitle: 'आज का कुल',
      thisSessionTitle: 'यह सत्र',
      toNextMalaTitle: 'अगली माला तक',
      toGoLabel: (formattedCount: string) => `${formattedCount} शेष`,
      toGoSuffix: 'शेष',
    },
    customDialog: {
      title: 'अपना कस्टम नाम दर्ज करें',
      subtitle: 'एक शब्द 6 बार दोहराया जाता है। अधिक शब्द 3 बार तक दोहराए जाते हैं।',
      closeAria: 'कस्टम नाम संवाद बंद करें',
      inputLabel: 'कस्टम नाम पाठ',
      inputPlaceholder: 'उदा. Om Namah Shivaya',
      counter: (formattedLen: string) =>
        `${formattedLen}/200। केवल अक्षर और स्पेस।`,
      error: 'केवल अक्षर और स्पेस, 1 से 200 अक्षर।',
      previewHeading: 'स्क्रीन पूर्वावलोकन',
      previewEmpty: 'आपका स्क्रीन पूर्वावलोकन यहाँ दिखेगा।',
      previewWorth: (formattedCount: string) =>
        `प्रति स्क्रीन ${formattedCount} नाम`,
      previewWeightedWorth: (
        formattedChants: string,
        formattedNaam: string,
        _isSingular: boolean
      ) =>
        `${formattedChants} जप · प्रति स्क्रीन ${formattedNaam} नाम`,
      weightLabel: 'प्रति पूर्ण जप नाम',
      weightHint: 'एक जप पूरा होने पर 1 से 108 नाम जुड़ेंगे',
      weightInputAria: 'प्रति पूर्ण जप नाम (1 से 108)',
      weightError: '1 से 108 के बीच एक पूर्ण संख्या लिखें।',
      cancelButton: 'रद्द करें',
      setButton: 'नाम सेट करें',
    },
  },
  settings: {
    title: 'सेटिंग्स',
    backAria: 'वापस जाएं',
    heroKicker: 'आपकी साधना',
    heroNoTarget: 'दैनिक लक्ष्य तय करें',
    heroDailyTarget: (valueLabel: string) => `दैनिक लक्ष्य: ${valueLabel}`,
    heroNaamLine: (naamName: string) => `नाम: ${naamName}`,
    heroEditTargetAction: 'लक्ष्य बदलें',
    backToSettingsAria: 'सेटिंग्स पर वापस जाएं',
    arrivingSoonBadge: 'जल्द आ रहा है',
    summaries: {
      practicesNone: 'कोई सक्रिय नहीं',
      remindersOff: 'बंद',
      remindersOnPrefix: 'चालू',
      remindersTargetShort: 'लक्ष्य',
      remindersNudgesShort: 'निरंतर स्मरण',
      remindersNoPractices: 'कोई सक्रिय रिमाइंडर नहीं',
      screenOnShort: 'स्क्रीन चालू रखें',
      screenAutoShort: 'ऑटो स्क्रीन स्लीप',
      pauseShort: (modeLabel: string) => `${modeLabel} विराम`,
      guruNotSet: 'चयनित नहीं',
      supportSubtitle: (version: string) => `प्रतिक्रिया, गोपनीयता, शर्तें · ${version}`,
    },
    sections: {
      sadhana: 'आपकी साधना',
      practices: 'साधना अंग',
      reminders: 'रिमाइंडर',
      appearance: 'रूप और अनुभव',
      timer: 'टाइमर और सत्र',
      language: 'भाषा',
      account: 'खाता',
      guru: 'गुरुदेव',
      support: 'जानकारी और सहायता',
    },
    groups: {
      personalization: 'व्यक्तिगतकरण',
      practice: 'साधना',
      preferences: 'प्राथमिकताएं',
      accountAndData: 'खाता और डेटा',
      aboutAndSupport: 'परिचय और सहायता',
    },
    profile: {
      greeting: (name: string) => (name ? `स्वागत है, ${name}` : 'स्वागत है'),
      localNote: 'केवल इसी डिवाइस पर सहेजा गया',
      editAction: 'बदलें',
      saveAction: 'सहेजें',
      cancelAction: 'रद्द करें',
      placeholder: 'आपका नाम',
    },
    dataBackup: {
      title: 'डेटा / बैकअप',
      summary: 'स्थानीय JSON बैकअप एक्सपोर्ट या इम्पोर्ट करें',
      evictionNote:
        'रिकॉर्ड बिना स्वचालित क्लाउड बैकअप के इसी डिवाइस के ब्राउज़र स्टोरेज में रहते हैं। ब्राउज़र या ऐप डेटा साफ़ करने से अनसेव्ड रिकॉर्ड हट सकते हैं—नियमित रूप से JSON बैकअप एक्सपोर्ट करें।',
    },
    dailyTargetTitle: 'दैनिक लक्ष्य',
    dailyTargetSubtitle: 'पिछले दिनों का पुराना लक्ष्य सुरक्षित रहता है',
    defaultNaamTitle: 'मुख्य नाम',
    practicesSubtitle: 'चुनें कि ऐप में कौन-से साधना अंग दिखें',
    naamJapToggleTitle: 'नाम जप',
    naamJapToggleSubtitle: 'टैप, टाइप, टाइमर और होम प्रगति',
    mantraPracticeToggleTitle: 'मंत्र साधना',
    mantraPracticeToggleSubtitle: 'दीक्षित मंत्र को नाम जप से अलग ट्रैक करें',
    mantraPracticeUninitiatedNote:
      'दीक्षित मंत्र साधना के लिए। आपका नाम जप रिकॉर्ड पूरी तरह अलग रहता है।',
    brahmacharyaToggleTitle: 'ब्रह्मचर्य',
    brahmacharyaToggleSubtitle: 'लाइफ़स्टाइल में दैनिक संयम ट्रैक करें',
    sleepWakeToggleTitle: 'प्रातः जागरण',
    sleepWakeToggleSubtitle: 'लाइफ़स्टाइल में प्रातःकालीन अभ्यास',
    remindersSection: {
      masterTitle: 'रिमाइंडर',
      masterSubtitle: 'ऐप खुले रहने पर शांत आमंत्रण',
      masterOffNote:
        'शांत घंटे और साधना रिमाइंडर सेट करने के लिए ऊपर रिमाइंडर चालू करें।',
      allPracticesOffNote:
        'रिमाइंडर सेट करने के लिए पहले कम से कम एक साधना अंग चालू करें।',
      quietHoursTitle: 'शांत घंटे',
      quietHoursSubtitle: 'विराम समय में रिमाइंडर रोकें',
      quietStartLabel: 'शांत समय प्रारंभ',
      quietEndLabel: 'शांत समय समाप्ति',
      vibrationLabel: 'कंपन (वाइब्रेशन)',
      vibrationUnsupported: 'इस ब्राउज़र में कंपन समर्थित नहीं है',
      perPracticeHeading: 'साधना रिमाइंडर',
      naamTargetTitle: 'नाम जप — लक्ष्य रिमाइंडर',
      naamTargetDescription:
        'आपके तय समय पर दैनिक स्मरण। आज का लक्ष्य पूरा होते ही रुक जाता है।',
      naamTargetTimeLabel: 'रिमाइंडर समय',
      naamTargetSuppressedNote: 'आज का दैनिक लक्ष्य पूरा हो गया — कल तक शांत रहेगा।',
      naamTargetArmedNote: (time12: string) =>
        `${time12} पर निर्धारित · आज का लक्ष्य पूरा होते ही रुक जाएगा।`,
      naamNudgesTitle: 'नाम जप — निरंतर स्मरण',
      naamNudgesDescription:
        'दिन भर में शांत अंतराल पर स्मरण। दैनिक लक्ष्य पूरा होने के बाद भी चलता है।',
      naamNudgesActiveNote: 'दैनिक लक्ष्य से स्वतंत्र रूप से सक्रिय।',
      naamNudgesPausedNote: 'आज के लिए रोका गया। कल स्वतः फिर शुरू होगा।',
      naamNudgesIntervalLabel: 'अंतराल',
      naamNudgesIntervals: {
        '30m': '30 मि.',
        '1h': '1 घंटा',
        '2h': '2 घंटे',
        custom: 'कस्टम',
      },
      naamNudgesWindowStartLabel: 'समय प्रारंभ',
      naamNudgesWindowEndLabel: 'समय समाप्ति',
      naamNudgesCapLabel: 'दैनिक सीमा',
      naamNudgesCapValue: (capLabel: string) => `प्रति दिन अधिकतम ${capLabel}`,
      naamNudgesCapDecreaseAria: 'दैनिक सीमा घटाएं',
      naamNudgesCapIncreaseAria: 'दैनिक सीमा बढ़ाएं',
      pauseForTodayButton: 'आज के लिए रोकें',
      resumeNudgesButton: 'फिर शुरू करें',
      mantraDailyTitle: 'मंत्र साधना',
      mantraDailyDescription: 'आपके चुने समय पर एक शांत दैनिक स्मरण।',
      brahmacharyaDailyTitle: 'ब्रह्मचर्य',
      brahmacharyaDailyDescription: 'आपके चुने समय पर एक शांत दैनिक स्मरण।',
      wakeUpDailyTitle: 'प्रातः जागरण',
      wakeUpDailyDescription:
        'प्रातः समय के बाद एक शांत स्मरण (यह अलार्म नहीं है)।',
      dailyTimeLabel: 'दैनिक रिमाइंडर समय',
      repeatOnLabel: 'दोहराने के दिन',
      weekdaysShort: {
        Mon: 'सोम',
        Tue: 'मंगल',
        Wed: 'बुध',
        Thu: 'गुरु',
        Fri: 'शुक्र',
        Sat: 'शनि',
        Sun: 'रवि',
      },
      repeatDaysEmptyNote: 'रिमाइंडर के लिए कम से कम एक दिन चुनें।',
      customTitleLabel: 'कस्टम सूचना शीर्षक',
      customMessageLabel: 'कस्टम सूचना संदेश',
      customTitlePlaceholders: {
        naamJap: 'नाम जप का समय',
        mantra: 'मंत्र साधना का समय',
        brahmacharya: 'ब्रह्मचर्य स्मरण',
        wakeUp: 'प्रातः जागरण स्मरण',
      },
      customMessagePlaceholders: {
        naamJap: 'जब भी सहज हो, शांत मन से कुछ पल नाम स्मरण करें।',
        mantra: 'अपने मंत्र अभ्यास के साथ शांत क्षण बिताएं।',
        brahmacharya: 'आज शांत, स्थिर और सजग रहें।',
        wakeUp: 'तैयार होने पर अपना प्रातः जागरण दर्ज करें।',
      },
    },
    themeTitle: 'थीम',
    themeOptions: {
      light: 'लाइट',
      dark: 'डार्क',
      system: 'सिस्टम',
    },
    weekStartTitle: 'सप्ताह का प्रारंभ',
    weekStartOptions: {
      monday: 'सोमवार',
      sunday: 'रविवार',
    },
    pressAnimationTitle: 'टैप एनीमेशन',
    pressAnimationSubtitle: 'सिस्टम के रिड्यूस्ड मोशन का स्वतः पालन करता है',
    motionOsReducedNote: 'सिस्टम रिड्यूस्ड मोशन चालू है — एनीमेशन कम किए गए हैं।',
    alwaysReduceMotionLabel: 'हमेशा एनीमेशन कम रखें',
    hapticVibrationTitle: 'हैप्टिक कंपन',
    hapticVibrationSubtitle: 'टैप और माला पूर्ण होने पर हल्का कंपन',
    vibrationUnsupported: 'इस ब्राउज़र में कंपन समर्थित नहीं है',
    soundTitle: 'ध्वनि',
    soundSubtitle: 'टाइमर पूरा होने पर हल्की घंटी',
    keepScreenOnTitle: 'स्क्रीन चालू रखें',
    keepScreenOnSubtitle: 'टाइमर चलते समय स्क्रीन को बंद होने से रोकता है',
    keepScreenOnUnsupported: 'इस ब्राउज़र में वेक लॉक समर्थित नहीं है',
    pauseAtEachMalaTitle: 'प्रत्येक माला पर विराम',
    pauseAtEachMalaSubtitle: '108 मनके पूर्ण होने पर छोटा विराम',
    pauseAtEachMalaOptions: {
      off: 'बंद',
      short: 'छोटा',
      long: 'लंबा',
    },
    timerAutoModalLabel: 'समाप्ति पर सत्र सारांश खोलें',
    rolloverTitle: 'मध्यरात्रि रीसेट',
    rolloverNote:
      'दैनिक गिनती स्थानीय मध्यरात्रि (00:00) पर साफ होती है। पिछले दिन सुरक्षित रहते हैं।',
    appLanguageTitle: 'ऐप भाषा',
    appLanguageEnglish: 'English',
    appLanguageHindi: 'हिंदी (Hindi)',
    appLanguageHindiToast: 'हिंदी भाषा सक्रिय है।',
    accountTitle: 'खाता और बैकअप',
    accountSubtitle: 'केवल इसी डिवाइस पर',
    accountSubtitleCloud: 'वैकल्पिक क्लाउड सिंक',
    accountArrivingSoonToast: 'खाता सिंक जल्द आ रहा है।',
    notificationsHonestNote:
      'ब्राउज़र सूचनाएं केवल तब काम करती हैं जब यह ऐप टैब खुला हो (OS बैकग्राउंड अलार्म नहीं)।',
    remindersTroubleRow: {
      title: 'रिमाइंडर काम नहीं कर रहे हैं',
      subtitle: 'बैटरी ऑप्टिमाइज़र और फ़ोकस सुझाव',
    },
    remindersNoticeDialog: {
      title: 'रिमाइंडर के बारे में सूचना',
      closeAria: 'रिमाइंडर सूचना बंद करें',
      paragraphs: [
        'Android डिवाइस में बैटरी ऑप्टिमाइज़र और बैकग्राउंड प्रतिबंध तय रिमाइंडर को देर से भेज सकते हैं या रोक सकते हैं। iOS और Android के Focus या Do Not Disturb मोड भी सूचनाओं को रोक सकते हैं।',
        'जहां आपका डिवाइस अनुमति दे, वहां Bhajan Tracker को बैटरी ऑप्टिमाइज़ेशन से बाहर रखें। ब्राउज़र में उपयोग करने पर रिमाइंडर केवल ऐप टैब खुले रहने पर चलते हैं।',
        'रिमाइंडर केवल शांत स्मरण हैं, अलार्म नहीं — ये डिवाइस जगाने की गारंटी नहीं देते।',
      ],
      dismissButton: 'समझ गया',
    },
    notificationsUnsupported: 'इस ब्राउज़र में सूचनाएं समर्थित नहीं हैं',
    notificationsBlocked: 'ब्राउज़र साइट सेटिंग्स में ब्लॉक है',
    guruTitle: 'आपके गुरुदेव (वैकल्पिक)',
    guruNone: 'चयनित नहीं',
    guruPrivacyNote: 'आपकी गुरु वरीयता केवल इसी डिवाइस पर रहती है और साझा नहीं की जाती।',
    guruChangeHint: 'बिना पुराना रिकॉर्ड मिटाए केवल संदर्भ बदलता है।',
    guruOther: 'अन्य गुरुदेव',
    guruNotInitiated: 'अभी दीक्षित नहीं',
    feedbackTitle: 'प्रतिक्रिया भेजें',
    feedbackSubtitle: 'सुझाव साझा करें या समस्या बताएं',
    feedbackCopied: 'प्रतिक्रिया ड्राफ्ट क्लिपबोर्ड पर कॉपी हो गया।',
    feedbackDialog: {
      title: 'प्रतिक्रिया भेजें',
      subtitle: 'विषय चुनकर अपना संदेश तैयार करें और कॉपी या ईमेल करें।',
      closeAria: 'प्रतिक्रिया संवाद बंद करें',
      topicLabel: 'विषय',
      topicListAria: 'प्रतिक्रिया विषय',
      topics: {
        general: 'सामान्य प्रतिक्रिया',
        bug: 'बग रिपोर्ट',
        feature: 'फ़ीचर अनुरोध',
      },
      messageLabel: 'आपका संदेश (वैकल्पिक)',
      messagePlaceholder: 'जो हुआ या जो बेहतर हो सकता है, वह लिखें...',
      draftPreviewLabel: 'ड्राफ्ट पूर्वावलोकन',
      copyDraftButton: 'ड्राफ्ट कॉपी करें',
      openMailButton: 'मेल ऐप खोलें',
      mailFallbackNote:
        'मेल ऐप सेट नहीं है? कहीं भी पेस्ट करने के लिए ड्राफ्ट कॉपी करें।',
    },
    rateTitle: 'ऐप को रेट करें',
    rateSubtitle: 'स्टोर लिस्टिंग',
    rateArrivingSoonToast: 'स्टोर रेटिंग जल्द आ रही है।',
    shareTitle: 'Bhajan Tracker साझा करें',
    shareSubtitle: 'किसी प्रियजन को शांति से आमंत्रित करें',
    shareArrivingSoonToast: 'साझा करने की सुविधा जल्द आ रही है।',
    privacyPolicyTitle: 'गोपनीयता नीति',
    privacyPolicySummary:
      'आपके नाम जप, लक्ष्य, प्रातः जागरण लॉग, ब्रह्मचर्य दिन और गुरु वरीयता केवल इसी डिवाइस के ब्राउज़र स्टोरेज में रहते हैं और कभी बेचे या अपलोड नहीं किए जाते।',
    readFullPrivacyLink: 'पूरी गोपनीयता नीति पढ़ें',
    termsTitle: 'शर्तें',
    termsSummary:
      'Bhajan Tracker व्यक्तिगत साधना के शांत सहयोगी के रूप में दिया गया है। ब्राउज़र रिमाइंडर केवल ऐप टैब खुले रहने पर काम करते हैं।',
    readFullTermsLink: 'पूरी शर्तें पढ़ें',
    offlineLegalMessage:
      'पूरी नीति देखने के लिए इंटरनेट कनेक्शन आवश्यक है। यह https://www.bhajantracker.com पर उपलब्ध है।',
    versionTitle: 'संस्करण',
    versionLabel: 'v2.1.0',
    account: {
      localOnlyTitle: 'केवल स्थानीय मोड',
      localOnlyHint:
        'इस बिल्ड में क्लाउड सिंक सक्रिय नहीं है। आपके रिकॉर्ड इसी डिवाइस पर रहते हैं—JSON कॉपी के लिए डेटा / बैकअप का उपयोग करें।',
      guestTitle: 'अतिथि (साइन इन नहीं है)',
      lastSynced: (timeLabel: string) => `अंतिम सिंक: ${timeLabel}`,
      never: 'कभी नहीं',
      pendingCount: (count: string) => `${count} लंबित`,
      resumeButton: 'फिर शुरू करें',
      syncToggleTitle: 'क्लाउड सिंक / बैकअप',
      syncToggleSubtitle:
        'वैकल्पिक बैच सिंक (ऐप खुलने पर, नेटवर्क जुड़ने पर, हर 5 मिनट में)',
      syncEnabledToast: 'क्लाउड सिंक चालू हो गया।',
      syncPausedToast: 'क्लाउड सिंक रोका गया (केवल स्थानीय मोड)।',
      signInButton: 'सिंक के लिए साइन इन करें',
      syncNowButton: 'अभी सिंक करें',
      syncingButton: 'सिंक हो रहा है...',
      signOutButton: 'साइन आउट',
      signedOutToast: 'साइन आउट हो गया। आपके स्थानीय रिकॉर्ड इस डिवाइस पर सुरक्षित हैं।',
      syncedSummaryToast: (
        entries: string,
        mantra: string,
        brahmacharya: string,
        wakeUp: string
      ) =>
        `सिंक हुआ: ${entries} नाम, ${mantra} मंत्र, ${brahmacharya} ब्रह्मचर्य, ${wakeUp} प्रातः जागरण।`,
      deleteSectionTitle: 'खाता और क्लाउड डेटा हटाएं',
      deleteSectionHint:
        'अपने रिकॉर्ड सुरक्षित रखने के लिए पहले स्थानीय JSON बैकअप एक्सपोर्ट करें।',
      exportBackupButton: 'JSON बैकअप एक्सपोर्ट करें',
      exportFirstButton: 'पहले बैकअप एक्सपोर्ट करें',
      backupExportedButton: 'बैकअप एक्सपोर्ट हो गया',
      backupExportedToast:
        'बैकअप एक्सपोर्ट हो गया। हटाने से पहले कृपया चेतावनी पढ़ें और पुष्टि करें।',
      backupExportFailedToast: 'बैकअप एक्सपोर्ट नहीं हो सका।',
      deleteCloudButton: 'क्लाउड डेटा हटाएं',
      deleteAccountButton: 'खाता हटाएं',
      deleteUnconfiguredToast: 'इस बिल्ड में क्लाउड सिंक सेट नहीं है।',
      deleteSignInCloudToast: 'क्लाउड डेटा हटाने के लिए पहले साइन इन करें।',
      deleteSignInAccountToast: 'अपना खाता हटाने के लिए पहले साइन इन करें।',
      deleteIrreversibleWarning:
        'स्थायी कार्रवाई: इसे वापस नहीं किया जा सकता, डेटा पुनर्प्राप्त नहीं होगा, और आपका सभी क्लाउड व खाता डेटा हर जगह से स्थायी रूप से हट जाएगा।',
      exportPromptBeforeDelete:
        'आपने अभी तक बैकअप एक्सपोर्ट नहीं किया है। डेटा हटाने से पहले कृपया JSON बैकअप एक्सपोर्ट करें।',
      acknowledgeIrreversibleLabel:
        'मैं समझता हूँ कि यह कार्रवाई स्थायी और अपरिवर्तनीय है और मेरा क्लाउड/खाता डेटा वापस नहीं मिल सकता।',
      exportRequiredToast: 'कृपया डेटा हटाने से पहले JSON बैकअप एक्सपोर्ट करें।',
      acknowledgeRequiredToast:
        'पुष्टि करने से पहले कृपया स्थायी विलोपन की स्वीकृति पर टिक करें।',
      deleteCloudFailedToast: 'क्लाउड डेटा हटाया नहीं जा सका।',
      deleteCloudSuccessToast:
        'क्लाउड डेटा साफ़ हो गया और साइन आउट हो गया। स्थानीय मोड तैयार है।',
      deleteAccountSuccessToast:
        'खाते का क्लाउड डेटा हटा दिया गया और साइन आउट हो गया। स्थानीय मोड तैयार है।',
      confirmDeleteCloudButton: 'क्लाउड डेटा हटाने की पुष्टि करें',
      confirmDeleteAccountButton: 'खाता हटाने की पुष्टि करें',
      cancelButton: 'रद्द करें',
    },
  },
  lifestyle: {
    title: 'लाइफ़स्टाइल',
    sliderAria: 'लाइफ़स्टाइल अभ्यास',
    tabs: {
      brahmacharya: 'ब्रह्मचर्य',
      wakeUp: 'प्रातः जागरण',
    },
    gatedCard: {
      title: 'लाइफ़स्टाइल अभ्यास',
      description:
        'जब चाहें, सेटिंग्स → आपकी साधना अंग में ब्रह्मचर्य या प्रातः जागरण चालू करें। आपके पिछले सभी रिकॉर्ड सुरक्षित रहते हैं।',
      openSettingsButton: 'सेटिंग्स खोलें',
      enableButton: 'ब्रह्मचर्य चालू करें',
      settingsHint: 'आप सेटिंग्स → आपकी साधना में कभी भी किसी अभ्यास को चालू या बंद कर सकते हैं।',
    },
    wakeUp: {
      title: 'प्रातः जागरण',
      subtitle: 'आपके दैनिक नाम जप के लिए एक शांत प्रातःकालीन आधार।',
      privacyNote: 'आपका जागरण लॉग केवल इसी डिवाइस पर रहता है और साझा नहीं किया जाता।',
      statusAwake: 'जब आप जागें, तब दर्ज करें',
      statusLoggedToday: (timeLabel: string) => `आज दर्ज · ${timeLabel}`,
      statusRestingSince: (timeLabel: string) => `${timeLabel} से विश्राम`,
      staleSessionPrompt:
        'एक पुराना विश्राम टाइमर अभी भी खुला है (18 घंटे से अधिक)। आप कभी भी "मैं जाग गया" दबा सकते हैं, या नीचे से इसे साफ़ कर सकते हैं।',
      primaryGoingToRest: 'विश्राम के लिए जा रहा हूँ',
      goingToRestSecondary: 'विश्राम प्रारंभ',
      primaryImAwake: 'मैं जाग गया',
      secondaryLogPast: 'पिछली रात दर्ज करें',
      adjustTimeHeading: 'समय समायोजित करें',
      adjustTimeButton: 'समय बदलें',
      cancelRestButton: 'विश्राम टाइमर हटाएं',
      sameAsUsualLabel: (time12: string) => `हमेशा की तरह (${time12})`,
      sameAsUsualShort: 'हमेशा की तरह',
      customTimeButton: 'कस्टम समय',
      nightVigilLabel: 'रात्रि जागरण (एकादशी / जागरण)',
      nightVigilHint:
        'साधना की रात्रि का सम्मान करता है और इसे छूटे विश्राम के रूप में नहीं गिनता। मध्यरात्रि के बाद (सुबह 4:00 से पहले) का समय उसी रात्रि से जुड़ता है।',
      nightVigilBadge: 'रात्रि जागरण',
      vigilNightAppliedNote: (dateLabel: string) =>
        `मध्यरात्रि के बाद का जागरण ${dateLabel} की रात्रि से जुड़ा।`,
      timezoneHint:
        'घड़ी या टाइम-ज़ोन में बदलाव दिखा — किसी एक रात की अवधि अलग दिख सकती है।',
      naamJapBridgePrompt: 'क्या आप नाम जप के लिए तैयार हैं?',
      naamJapBridgeButton: 'नाम जप खोलें',
      lastNightHeading: 'कल रात्रि',
      lastNightEmpty: 'अभी तक कोई जागरण दर्ज नहीं है। शुरू करने के लिए ऊपर टैप करें।',
      lastNightNightVigilRest: (wakeLabel: string, restDuration: string) =>
        `रात्रि जागरण · ${wakeLabel} पर जागरण · लगभग ${restDuration} विश्राम`,
      lastNightNightVigilNoRest: (wakeLabel: string) =>
        `रात्रि जागरण · ${wakeLabel} पर प्रातः आधार`,
      lastNightWokeRest: (wakeLabel: string, restDuration: string) =>
        `${wakeLabel} पर जागरण · लगभग ${restDuration} विश्राम`,
      lastNightWokeNoRest: (wakeLabel: string) => `${wakeLabel} पर जागरण`,
      restArrowSummary: (bedLabel: string, wakeLabel: string, restDuration: string) =>
        `${bedLabel} → ${wakeLabel} · ${restDuration}`,
      chartTitle: 'जागरण समय',
      chartRanges: {
        week: 'सप्ताह',
        month: 'माह',
        '3months': '3 माह',
      },
      chartPrevPeriodAria: 'पिछली अवधि',
      chartNextPeriodAria: 'अगली अवधि',
      chartNeedsMoreDaysTitle: 'कुछ और दिन चाहिए',
      chartNeedsMoreDaysBody:
        'यहाँ जागरण समय का चार्ट देखने के लिए कम से कम दो प्रातः दर्ज करें।',
      chartNoEntriesInPeriod: 'इस अवधि में अभी कोई जागरण दर्ज नहीं है।',
      chartTapDotHint: 'विवरण के लिए बिंदु पर टैप करें',
      chartVigilLegend: 'रात्रि जागरण',
      editWindowButton: 'समय सीमा बदलें',
      preferredWindowLabel: (start12: string, end12: string) =>
        `पसंदीदा समय सीमा: ${start12} – ${end12}`,
      reflectionWithSpread: (formattedSpread: string) =>
        `इस सप्ताह आपका जागरण लगभग ${formattedSpread} के भीतर रहा।`,
      reflectionSteadySame: 'इस सप्ताह आपका जागरण एक ही समय पर स्थिर रहा।',
      reflectionSingleDay: 'इस सप्ताह एक प्रातः दर्ज हुई है। आपकी लय धीरे-धीरे स्पष्ट होगी।',
      recentHeading: 'हाल की रात्रियाँ',
      recentEmpty: 'समय बदलने या रात्रि जागरण चिह्नित करने के लिए किसी भी दर्ज सुबह पर टैप करें।',
      wakeOnlyLabel: 'केवल जागरण लॉग',
      undoButton: 'पूर्ववत करें',
      undoSavedLabel: (dateLabel: string) => `${dateLabel} के लिए सहेजा गया`,
      chips: {
        m15: '15 मि. पहले',
        m30: '30 मि. पहले',
        m60: '60 मि. पहले',
      },
      sheet: {
        logTitle: 'जागरण दर्ज करें',
        editTitle: 'प्रातः रिकॉर्ड संपादित करें',
        windowTitle: 'पसंदीदा जागरण समय सीमा',
        windowHint: 'एक शांत प्रातःकालीन मार्गदर्शक — कोई कठोर समय-सीमा नहीं।',
        windowStartLabel: 'सीमा प्रारंभ',
        windowEndLabel: 'सीमा समाप्ति',
        windowSaveButton: 'समय सीमा सहेजें',
        dateLabel: 'जागरण तिथि',
        todayChip: 'आज',
        yesterdayChip: 'कल',
        pickDateChip: 'तिथि चुनें',
        wakeTimeLabel: 'जागरण समय',
        bedTimeLabel: 'शयन समय (वैकल्पिक)',
        bedTimeSkipHint: 'केवल जागरण दर्ज करने के लिए खाली छोड़ें, या वैकल्पिक शयन समय जोड़ें।',
        useSuggestedBedTime: (time12: string) => `सुझाव ${time12}`,
        setBedTimeButton: 'शयन समय जोड़ें',
        clearBedTime: 'शयन समय हटाएं',
        extremeDurationTitle: 'क्या यह समय सही है?',
        extremeDurationBody: (formattedDuration: string) =>
          `गणना किया गया विश्राम लगभग ${formattedDuration} है। यात्रा या घड़ी बदलने से एक रात की अवधि अलग दिख सकती है — ऐसे ही सहेजें या ऊपर बदलें।`,
        extremeConfirmSave: 'हाँ, इसे सहेजें',
        saveButton: 'रिकॉर्ड सहेजें',
        deleteButton: 'रिकॉर्ड हटाएं',
        cancelButton: 'रद्द करें',
      },
    },
    brahmacharya: {
      heroKicker: 'ब्रह्मचर्य',
      daySingular: 'दिन तक निष्ठावान',
      dayPlural: 'दिन तक निष्ठावान',
      zeroCopy: 'आज शांत नई शुरुआत — संयम में स्थिर रहें',
      loggedTodayCopy: 'आज का दिन सम्मानित है। शांत और स्थिर रहें।',
      ongoingCopy: 'शांत गति बनी हुई है। तैयार होने पर आज का दिन दर्ज करें।',
      stageLabel: (stageName: string, range: string) =>
        range === '0' ? stageName : `${stageName} (${range} दिन)`,
      bestStreakLabel: (formattedCount: string, isSingular: boolean) =>
        `सर्वश्रेष्ठ: ${formattedCount} ${isSingular ? 'दिन' : 'दिन'}`,
      logTodayButton: 'आज दर्ज करें',
      loggedTodayButton: 'आज दर्ज हो गया',
      heatmapTitle: 'वार्षिक साधना',
      legendNotCompleted: 'अपूर्ण',
      legendCompleted: 'पूर्ण',
      openCalendarAria: 'पिछले दिन दर्ज करने के लिए कैलेंडर खोलें',
      calendarTitle: 'पिछले ब्रह्मचर्य दिन दर्ज करें',
      calendarHint: 'पूर्ण चिह्नित करने या हटाने के लिए आज तक किसी भी दिन पर टैप करें।',
      completedLabel: 'पूर्ण',
      notCompletedLabel: 'अपूर्ण',
      upcomingLabel: 'आगामी',
      monthlyChartTitle: 'पूर्ण दिन / माह',
      monthlyChartHint: 'पूर्ण दिन देखने के लिए किसी माह पर टैप या होवर करें',
      monthlyChartTooltip: (
        monthYear: string,
        formattedCount: string,
        isSingular: boolean
      ) =>
        `${monthYear} · ${formattedCount} ${isSingular ? 'दिन' : 'दिन'} पूर्ण`,
      progressHeading: 'प्रगति',
      progressYearRangeLabel: (startYear: number, endYear: number) =>
        `${startYear} – ${endYear}`,
      totalsHeading: 'कुल योग',
      totalsThisWeek: 'इस सप्ताह',
      totalsAll: 'कुल',
      dayUnitSingular: 'दिन',
      dayUnitPlural: 'दिन',
      badgeDaySingular: 'दिन',
      badgeDayPlural: 'दिन',
      badgeAchieved: 'पूर्ण',
      badgeLocked: 'शेष',
      milestonesHeading: 'संयम का मार्ग',
      milestonesSubtitle: 'आपकी ब्रह्मचर्य यात्रा के शांत पड़ाव।',
      heroAlt: 'ब्रह्मचर्य ध्यान साधना चित्र',
      freshStartTierName: 'नई शुरुआत',
      milestoneDaysToTier: (
        daysFormatted: string,
        _isSingular: boolean,
        tierName: string
      ) => `${tierName} तक ${daysFormatted} दिन`,
      milestoneAttained: (tierName: string) => `${tierName} प्राप्त`,
      milestoneFractionRight: (
        currentFormatted: string,
        nextFormatted: string
      ) => `${currentFormatted} / ${nextFormatted} दिन`,
      milestoneMaxRight: (daysFormatted: string) => `${daysFormatted} दिन`,
      weekBucketLabels: {
        W1: 'स1',
        W2: 'स2',
        W3: 'स3',
        W4: 'स4',
        'W4+': 'स4+',
        'Week 1': 'सप्ताह 1',
        'Week 2': 'सप्ताह 2',
        'Week 3': 'सप्ताह 3',
        'Week 4': 'सप्ताह 4',
        'Week 4+': 'सप्ताह 4+',
      } as const,
      tiers: {
        1: {
          title: 'प्रारंभ',
          supportingLine: 'पहला शांत कदम रखा गया है।',
        },
        7: {
          title: 'संकल्पी',
          supportingLine: 'आपका संकल्प जड़ पकड़ रहा है।',
        },
        15: {
          title: 'निष्ठावान',
          supportingLine: 'हर दिन के साथ स्थिरता बढ़ रही है।',
        },
        30: {
          title: 'संयमी',
          supportingLine: 'दैनिक लय में शांत आत्म-संयम।',
        },
        60: {
          title: 'साधक',
          supportingLine: 'भक्ति और अनुशासन साथ चल रहे हैं।',
        },
        100: {
          title: 'दृढ़ संकल्पी',
          supportingLine: 'दृढ़ संकल्प के सौ पावन दिन।',
        },
        200: {
          title: 'स्थिर चित्त',
          supportingLine: 'मन गहरी शांति में स्थिर हो रहा है।',
        },
        365: {
          title: 'नियम निष्ठ',
          supportingLine: 'निष्ठापूर्ण अभ्यास का पूरा एक वर्ष।',
        },
        500: {
          title: 'आत्म संयमी',
          supportingLine: 'गहरा आंतरिक संतुलन आपके दिनों का मार्गदर्शन करता है।',
        },
        1000: {
          title: 'अखंड साधक',
          supportingLine: 'संयम के मार्ग पर अटूट प्रकाश।',
        },
      } as const,
    },
  },
};

export const LOCALE_DICTIONARIES = {
  en: EN,
  hi: HI,
} as const;

export function getActiveLocale(): AppLocale {
  try {
    if (typeof localStorage === 'undefined') return 'en';
    const rawSettings = localStorage.getItem('bhakti_settings');
    if (rawSettings) {
      const parsed = JSON.parse(rawSettings) as { language?: unknown };
      if (parsed?.language === 'hi' || parsed?.language === 'en') {
        return parsed.language;
      }
    }
    const saved = localStorage.getItem('bhakti_language');
    if (saved === 'hi' || saved === 'en') return saved;
  } catch {
    // Ignore storage read errors
  }
  return 'en';
}

function getByPath(obj: unknown, path: string): unknown {
  const parts = path.split('.');
  let current: unknown = obj;
  for (const part of parts) {
    if (current == null || typeof current !== 'object') return undefined;
    current = (current as Record<string, unknown>)[part];
  }
  return current;
}

function isNonEmptyValue(val: unknown): boolean {
  if (val === undefined || val === null) return false;
  if (typeof val === 'string') return val.length > 0;
  return true;
}

/**
 * Look up a localized string by dot-separated key from `bhakti_settings.language`,
 * falling back to English cleanly whenever a Hindi key is missing or empty.
 */
export function t(
  key: string,
  params?: Record<string, string | number> | unknown[],
  localeOverride?: AppLocale
): string {
  const locale = localeOverride ?? getActiveLocale();
  const primary = locale === 'hi' ? getByPath(HI, key) : undefined;
  const fallback = getByPath(EN, key);
  const resolved = isNonEmptyValue(primary) ? primary : fallback;

  if (typeof resolved === 'function') {
    const args = Array.isArray(params)
      ? params
      : params !== undefined
        ? [params]
        : [];
    const output = (resolved as (...fnArgs: unknown[]) => string)(...args);
    if (output && output.length > 0) return output;
    if (typeof fallback === 'function') {
      return (fallback as (...fnArgs: unknown[]) => string)(...args);
    }
    return '';
  }

  if (typeof resolved === 'string') {
    if (params && !Array.isArray(params) && typeof params === 'object') {
      return resolved.replace(/\{(\w+)\}/g, (_, token: string) =>
        token in params ? String(params[token]) : `{${token}}`
      );
    }
    return resolved;
  }

  return key;
}

function mergeLocaleNode<T>(enNode: T, hiNode: unknown): T {
  if (hiNode === undefined || hiNode === null) return enNode;
  if (typeof enNode === 'string') {
    return (typeof hiNode === 'string' && hiNode.length > 0 ? hiNode : enNode) as T;
  }
  if (typeof enNode === 'function') {
    return (typeof hiNode === 'function' ? hiNode : enNode) as T;
  }
  if (Array.isArray(enNode)) {
    if (!Array.isArray(hiNode) || hiNode.length !== enNode.length) {
      return enNode;
    }
    return enNode.map((item, idx) => mergeLocaleNode(item, hiNode[idx])) as T;
  }
  if (typeof enNode === 'object' && enNode !== null && typeof hiNode === 'object') {
    const result: Record<string, unknown> = {};
    const hiObj = hiNode as Record<string, unknown>;
    for (const key of Object.keys(enNode)) {
      result[key] = mergeLocaleNode(
        (enNode as Record<string, unknown>)[key],
        hiObj[key]
      );
    }
    return result as T;
  }
  return enNode;
}

/** Return the full typed dictionary for `locale` with per-key fallback to English. */
export function getStrings(locale: AppLocale = getActiveLocale()): StringsDictionary {
  if (locale === 'en') return EN;
  return mergeLocaleNode(EN, HI);
}

/** React hook returning the active locale and merged dictionary, syncing live with settings updates. */
export function useLocalizedStrings(): {
  locale: AppLocale;
  strings: StringsDictionary;
  t: (
    key: string,
    params?: Record<string, string | number> | unknown[]
  ) => string;
} {
  const [locale, setLocale] = useState<AppLocale>(() => getActiveLocale());

  useEffect(() => {
    const sync = () => setLocale(getActiveLocale());
    window.addEventListener('bhakti-settings-updated', sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener('bhakti-settings-updated', sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const strings = getStrings(locale);
  const translate = (
    key: string,
    params?: Record<string, string | number> | unknown[]
  ) => t(key, params, locale);

  return { locale, strings, t: translate };
}
