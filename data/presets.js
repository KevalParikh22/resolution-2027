(function (root) {
  'use strict';

  // Goals and obstacles with forStages show only for those starting stages; without it they fit every stage.
  var SINGLE_STAGES = ['dating'];
  var COUPLE_STAGES = ['busy-couple', 'friction', 'strong-pair'];

  var WEEKLY_HOURS = [
    { id: '3-5', label: '3–5 hrs / week', hint: 'Lean, low-friction actions only' },
    { id: '6-9', label: '6–9 hrs / week', hint: 'Steady weekly execution' },
    { id: '10+', label: '10+ hrs / week', hint: 'Room for stretch milestones' }
  ];

  var STRENGTHS = [
    { id: 'consistency', label: 'Consistent execution' },
    { id: 'analytical', label: 'Analytical planning' },
    { id: 'deep-focus', label: 'Deep focus' },
    { id: 'communication', label: 'Communication' },
    { id: 'hands-on', label: 'Hands-on building' },
    { id: 'budget-discipline', label: 'Budget discipline' },
    { id: 'quick-learner', label: 'Quick learner' },
    { id: 'networking', label: 'People & networking' },
    { id: 'creative', label: 'Creative problem-solving' },
    { id: 'resilience', label: 'Resilience under pressure' }
  ];

  var OVERALL_BLOCKERS = [
    {
      id: 'too-many-goals',
      label: 'Chasing too many goals at once',
      guardrail: {
        domainLabel: 'Focus Rule',
        headline: 'Freeze new side commitments until at least one active P1 milestone ships.',
        why: 'Prevents the scatter pattern that stalled 2025–2026 progress.',
        cadence: 'Rule · Active all year',
        metric: 'Max 3–4 active domains',
        quarter: 'Q1'
      }
    },
    {
      id: 'low-energy',
      label: 'Low energy / burnout cycles',
      guardrail: {
        domainLabel: 'Energy Rule',
        headline: 'Protect one screen-free recovery evening every week and cap weekday late work.',
        why: 'Stops pushing hard for 3 weeks and crashing the next 2.',
        cadence: 'Weekly · Protected',
        metric: '1 rest night / week',
        quarter: 'Q1'
      }
    },
    {
      id: 'distractions',
      label: 'Phone & digital distractions',
      guardrail: {
        domainLabel: 'Focus Rule',
        headline: 'Run your top daily priority in the first 60 minutes before opening feeds or chats.',
        why: 'Reclaims high-energy morning focus from passive scrolling.',
        cadence: 'Daily · First 60 min',
        metric: '5 focused mornings / week',
        quarter: 'Q1'
      }
    },
    {
      id: 'unplanned-expenses',
      label: 'Unexpected expenses derailing plans',
      guardrail: {
        domainLabel: 'Money Rule',
        headline: 'Route a fixed "surprise bills" transfer on payday before discretionary spending.',
        why: 'Keeps one unexpected bill from knocking your entire year off track.',
        cadence: 'Monthly · Payday auto',
        metric: '1 dedicated buffer bucket',
        quarter: 'Q1'
      }
    },
    {
      id: 'perfectionism',
      label: 'Waiting for the perfect time to start',
      guardrail: {
        domainLabel: 'Action Rule',
        headline: 'Launch every major goal as a 14-day rough version before optimizing details.',
        why: 'Replaces stalled planning with real feedback and momentum.',
        cadence: 'Bi-weekly · Checkpoint',
        metric: 'Ship rough draft in 14 days',
        quarter: 'Q1'
      }
    },
    {
      id: 'inconsistent-schedule',
      label: 'Unpredictable weeks breaking streaks',
      guardrail: {
        domainLabel: 'Backup Rule',
        headline: 'Set a 15-minute fallback version of each P1 habit strictly for chaotic days.',
        why: 'Prevents one busy week from turning into a lost month.',
        cadence: 'On busy days',
        metric: 'Zero double-misses',
        quarter: 'Q2'
      }
    }
  ];

  var THEMES_2027 = [
    { id: 'stabilize', label: 'Stabilize & Reset', hint: 'Fix leaks, energy, and basics first' },
    { id: 'health-first', label: 'Health First', hint: 'Build strength, sleep, and calm' },
    { id: 'build-compound', label: 'Build & Compound', hint: 'Steady weekly progress that stacks' },
    { id: 'career-leap', label: 'Career Leap', hint: 'Focus hard on growth and leverage' },
    { id: 'balanced-growth', label: 'Balanced Growth', hint: 'Meaningful wins without burnout' },
    { id: 'simplify', label: 'Simplify & Focus', hint: 'Fewer commitments, stronger results' }
  ];

  var TRENDS = [
    { id: 'slipped', label: 'Got worse', symbol: '↓' },
    { id: 'flat', label: 'About the same', symbol: '→' },
    { id: 'improved', label: 'Got better', symbol: '↑' }
  ];

  var DOMAINS = [
    {
      id: 'career',
      label: 'Mission (Career or Business)',
      shortLabel: 'Mission',
      group: 'Work',
      tag: 'MSN',
      description: 'Role growth, high-leverage skills, revenue, or business systems.',
      defaultScore: 6,
      stages: [
        { id: 'foundation', label: 'Early / building foundation', hint: 'Still proving core skills or offer' },
        { id: 'ready-leap', label: 'Ready for next level', hint: 'Strong work, need visibility or raise' },
        { id: 'stalled', label: 'Stalled / craving change', hint: 'Feeling flat or ready to pivot' },
        { id: 'scaling', label: 'Growing / scaling output', hint: 'Demand exists, time is the bottleneck' }
      ],
      frictions: [
        {
          id: 'low-visibility',
          label: 'Doing good work nobody sees',
          quote: 'I do good work, but nobody notices',
          stopDoing: 'Assuming great execution automatically earns promotion or better clients.',
          tacticalFix: 'Send one crisp monthly impact summary tying work directly to measurable results.'
        },
        {
          id: 'reactive-work',
          label: 'Too much reactive busywork',
          quote: 'My day disappears into messages',
          stopDoing: 'Checking messages all day and accepting low-leverage tasks by default.',
          tacticalFix: 'Block one protected 90-minute morning window strictly for growth-moving work.'
        },
        {
          id: 'skill-hopping',
          label: 'Jumping between too many ideas',
          quote: 'I keep starting new ideas',
          stopDoing: 'Buying new courses or starting side ideas before finishing the active one.',
          tacticalFix: 'Pick one commercial skill or paid offer and give it a strict 90-day sprint.'
        },
        {
          id: 'waiting-ready',
          label: 'Over-preparing before pitching',
          quote: 'I polish too long before I pitch',
          stopDoing: 'Polishing portfolios, decks, or products privately past 80% ready.',
          tacticalFix: 'Pitch 3–5 real decision-makers or buyers weekly using a simple 1-page proof.'
        }
      ],
      presets: [
        {
          id: 'car-promotion',
          label: 'Earn next level, promotion, or raise',
          summary: 'Convert reliable execution into visible senior-level impact.',
          targetPlaceholder: 'e.g. Senior title or +15% compensation by Q4',
          effort: 'heavy',
          strengthMatches: ['communication', 'analytical', 'consistency'],
          stopDoing: 'Staying quiet about outcomes and waiting for annual review week to make your case.',
          successMetric: 'Written next-level scope agreed in Q1 + 3 documented high-impact deliveries.',
          firstWeekMove: 'Draft a 1-page list of your 2026 wins and request a 30-min growth alignment chat.',
          quarterPlan: {
            q1: 'Lock exact next-level criteria with your manager and start a weekly impact log.',
            q2: 'Lead one cross-team project tied directly to a top business metric.',
            q3: 'Share a mid-year proof summary and close the single remaining skill gap.',
            q4: 'Present your full documented 2027 case for promotion or compensation step-up.'
          },
          actions: [
            { id: 'car-pr-1', quarter: 'Q1', kind: 'foundation', headline: 'Agree on 2–3 concrete next-level outcomes in writing during Q1.', cadence: 'Q1 · 1 meeting', metric: 'Written growth goals' },
            { id: 'car-pr-2', quarter: 'Q2', kind: 'execution', headline: 'Own one high-visibility initiative that removes a real team bottleneck.', cadence: 'Q2–Q3 · Weekly focus', metric: '1 flagship shipped project' },
            { id: 'car-pr-3', quarter: 'Q4', kind: 'milestone', headline: 'Compile metrics from Q1–Q3 into a concise 1-page promotion or raise brief.', cadence: 'Q3–Q4 · Review prep', metric: 'Documented impact brief' }
          ]
        },
        {
          id: 'car-skill',
          label: 'Master one career-multiplying skill',
          summary: 'Build rare depth in one high-value skill instead of skimming five.',
          targetPlaceholder: 'e.g. Ship 3 real AI/product projects by Sep',
          effort: 'medium',
          strengthMatches: ['quick-learner', 'deep-focus', 'hands-on'],
          stopDoing: 'Binge-watching passive tutorials with nothing built to show for them.',
          successMetric: '3 applied real-world projects or internal demos completed using the new skill.',
          firstWeekMove: 'Pick 1 primary resource, close extra tabs, and schedule three 60-min practice blocks.',
          quarterPlan: {
            q1: 'Finish core fundamentals and complete project #1 on a real small problem.',
            q2: 'Apply the skill directly inside day-to-day work and gather honest feedback.',
            q3: 'Ship a stronger portfolio project #2 solving a measurable business problem.',
            q4: 'Teach or document what you learned publicly to cement go-to credibility.'
          },
          actions: [
            { id: 'car-sk-1', quarter: 'Q1', kind: 'foundation', headline: 'Lock one structured learning path and block 3 focused practice hours weekly.', cadence: 'Weekly · 3 hrs', metric: '1 skill · 0 tutorial hops' },
            { id: 'car-sk-2', quarter: 'Q2', kind: 'execution', headline: 'Ship 2 applied mini-projects directly tied to real work problems.', cadence: 'Q2–Q3 · Project sprint', metric: '2 working artifacts' },
            { id: 'car-sk-3', quarter: 'Q4', kind: 'milestone', headline: 'Publish 1 concise case study or internal demo proving real-world mastery.', cadence: 'Q4 · Showcase', metric: '1 visible proof piece' }
          ]
        },
        {
          id: 'car-business-offer',
          label: 'Launch or grow a paid offer / business',
          summary: 'Turn one clear solution into steady paying clients or revenue.',
          targetPlaceholder: 'e.g. 5 paying clients or ₹1L/mo side revenue',
          effort: 'heavy',
          strengthMatches: ['hands-on', 'creative', 'communication', 'networking'],
          stopDoing: 'Adding features or rebranding before talking to real paying buyers.',
          successMetric: 'Consistent monthly collected revenue from one repeatable core offer.',
          firstWeekMove: 'Write your offer in 4 lines (who, problem, result, price) and message 5 warm contacts.',
          quarterPlan: {
            q1: 'Validate one clear offer with 15 buyer conversations and close your first paid test.',
            q2: 'Deliver cleanly, capture 2 real testimonials, and refine pricing/scope.',
            q3: 'Double down on your single best lead channel with weekly outreach.',
            q4: 'Convert best clients into retainers or referrals for predictable 2028 revenue.'
          },
          actions: [
            { id: 'car-bo-1', quarter: 'Q1', kind: 'foundation', headline: 'Package one fixed-scope paid offer (clear outcome, price, timeline) on 1 page.', cadence: 'Q1 · 2 hrs', metric: '1 live buyer-ready offer' },
            { id: 'car-bo-2', quarter: 'Q2', kind: 'execution', headline: 'Run 5 targeted buyer conversations or warm follow-ups every single week.', cadence: 'Weekly · 90 min', metric: '20 conversations / month' },
            { id: 'car-bo-3', quarter: 'Q3', kind: 'milestone', headline: 'Capture proof from early clients and raise rates or launch a retainer tier.', cadence: 'Q3 · Review', metric: 'Higher revenue per client' }
          ]
        },
        {
          id: 'car-systems',
          label: 'Systemize work & reclaim focused hours',
          summary: 'Eliminate repeat admin, protect margins, and stop being the bottleneck.',
          targetPlaceholder: 'e.g. Cut 5 hrs/week of manual work by Jun',
          effort: 'medium',
          strengthMatches: ['analytical', 'deep-focus', 'budget-discipline'],
          stopDoing: 'Re-solving the same recurring tasks from scratch every single week.',
          successMetric: '5+ weekly hours reclaimed and clean repeatable templates for core workflows.',
          firstWeekMove: 'List the top 3 repeat tasks you did this week and template the easiest one.',
          quarterPlan: {
            q1: 'Audit 1 work week to spot top time drains and cancel unused software/tools.',
            q2: 'Build clean reusable checklists for onboarding, delivery, and follow-up.',
            q3: 'Automate or delegate one low-leverage weekly workflow completely.',
            q4: 'Drop the bottom 20% low-margin/low-impact commitments ahead of 2028.'
          },
          actions: [
            { id: 'car-sy-1', quarter: 'Q1', kind: 'foundation', headline: 'Cut unused subscriptions and document your 3 highest-friction recurring workflows.', cadence: 'Q1 · 2 hrs', metric: '3 simple checklists' },
            { id: 'car-sy-2', quarter: 'Q2', kind: 'execution', headline: 'Standardize templates and automate or offload one repeat weekly chore.', cadence: 'Q2 · Sprint', metric: '1 workflow handed off' },
            { id: 'car-sy-3', quarter: 'Q3', kind: 'milestone', headline: 'Review effective return per hour and prune one low-value workstream.', cadence: 'Q3 · Audit', metric: '5 hrs/week reclaimed' }
          ]
        },
        {
          id: 'car-pivot',
          label: 'Transition roles or pivot cleanly',
          summary: 'Move intentionally toward work that fits your next 3 years.',
          targetPlaceholder: 'e.g. Move into Product/Design role by Q3',
          effort: 'heavy',
          strengthMatches: ['networking', 'communication', 'resilience'],
          stopDoing: 'Spray-and-pray cold applications with a generic resume.',
          successMetric: 'Shortlist of 15–20 target teams, active warm intros, and strong offer interviews.',
          firstWeekMove: 'Pick 10 target companies and refresh your headline around the role you want next.',
          quarterPlan: {
            q1: 'Reposition resume, portfolio, and target role story around 2 strong proof pieces.',
            q2: 'Run 2 informational chats monthly with insiders to learn real hiring signals.',
            q3: 'Apply selectively via warm referrals and run focused mock interview prep.',
            q4: 'Negotiate calmly from clarity—prioritize role trajectory, manager, and learning.'
          },
          actions: [
            { id: 'car-pv-1', quarter: 'Q1', kind: 'foundation', headline: 'Rewrite resume and 2 sharp case studies tailored strictly to your target role.', cadence: 'Q1 · 4 hrs', metric: 'Target-ready positioning' },
            { id: 'car-pv-2', quarter: 'Q2', kind: 'execution', headline: 'Hold 2 insider coffee/video chats monthly to build warm context and referrals.', cadence: 'Bi-weekly · 30 min', metric: '12+ warm conversations' },
            { id: 'car-pv-3', quarter: 'Q3', kind: 'milestone', headline: 'Target 15–20 high-fit roles with tailored applications and practiced impact stories.', cadence: 'Q3 · Active search', metric: 'High-fit interview slate' }
          ]
        }
      ]
    },
    {
      id: 'money',
      label: 'Money / Finances',
      shortLabel: 'Money',
      group: 'Work',
      tag: 'FIN',
      description: 'Cash buffer, debt freedom, automated investing, and saving discipline.',
      defaultScore: 6,
      stages: [
        { id: 'tight', label: 'Tight / little buffer', hint: 'Under 1 month of expenses saved' },
        { id: 'building', label: 'Building buffer (1–3 mo)', hint: 'Some cushion, inconsistent saving' },
        { id: 'ready-invest', label: 'Buffer ready, low investing', hint: 'Cash exists, wealth plan lags' },
        { id: 'optimizing', label: 'Investing consistently', hint: 'Ready to optimize rate & returns' }
      ],
      frictions: [
        {
          id: 'impulse-leaks',
          label: 'Impulse / convenience spending',
          quote: 'Small buys add up without me noticing',
          stopDoing: 'Buying non-essential upgrades the same day you spot them.',
          tacticalFix: 'Route savings out on payday first and give yourself one guilt-free weekly spend cap.'
        },
        {
          id: 'no-automation',
          label: 'Saving only whatever is left over',
          quote: 'I save whatever is left, which is rarely much',
          stopDoing: 'Waiting until month-end to see how much remains to save or invest.',
          tacticalFix: 'Automate fixed transfers the morning after income lands so saving runs first.'
        },
        {
          id: 'surprise-bills',
          label: 'Irregular bills breaking the budget',
          quote: 'Big bills keep catching me off guard',
          stopDoing: 'Treating annual renewals, gifts, or repairs as "unforeseen emergencies."',
          tacticalFix: 'Divide known yearly bills by 12 and save a bit each month for them.'
        },
        {
          id: 'overthinking',
          label: 'Overthinking where to invest',
          quote: 'I keep researching and never invest',
          stopDoing: 'Holding idle cash for months waiting for the "perfect" market entry.',
          tacticalFix: 'Pick one simple low-cost diversified fund rule and start automatically this month.'
        }
      ],
      presets: [
        {
          id: 'fin-emergency-fund',
          label: 'Build a real emergency buffer',
          summary: 'Buy calm sleep and protect yourself from surprise shocks.',
          targetPlaceholder: 'e.g. Save 4 months core expenses by Nov',
          effort: 'medium',
          strengthMatches: ['budget-discipline', 'consistency', 'analytical'],
          stopDoing: 'Keeping emergency cash mixed inside your daily spending account.',
          successMetric: '3–6 months of bare-bones essential living costs parked in a separate reserve.',
          firstWeekMove: 'Total 1 bare-bones month of essentials (rent, food, bills) and open a separate bucket.',
          quarterPlan: {
            q1: 'Lock exact target number, cut 2–3 dead subscriptions, and turn on payday auto-transfer.',
            q2: 'Hit your first 1–2 month milestone and route 50% of any bonus straight in.',
            q3: 'Keep transfers running untouched through travel or festive spending.',
            q4: 'Finalize target buffer and redirect future surplus into monthly investing.'
          },
          actions: [
            { id: 'fin-ef-1', quarter: 'Q1', kind: 'foundation', headline: 'Calculate 1 essential month of costs and turn on a separate payday auto-transfer.', cadence: 'Q1 · 45 min setup', metric: 'Automated monthly transfer' },
            { id: 'fin-ef-2', quarter: 'Q2', kind: 'execution', headline: 'Cancel unused recurring bills and redirect 50% of bonuses/refunds to reserve.', cadence: 'Q2 · Audit + rule', metric: 'Faster buffer run-rate' },
            { id: 'fin-ef-3', quarter: 'Q4', kind: 'milestone', headline: 'Reach target 3–6 month reserve untouched and flip surplus cash to investing.', cadence: 'Q4 · Handoff', metric: 'Target months funded' }
          ]
        },
        {
          id: 'fin-clear-debt',
          label: 'Eliminate high-interest debt',
          summary: 'Stop interest drag and free up monthly cash flow permanently.',
          targetPlaceholder: 'e.g. Clear ₹1.5L credit card by Oct',
          effort: 'medium',
          strengthMatches: ['budget-discipline', 'resilience', 'consistency'],
          stopDoing: 'Adding fresh discretionary spend onto a card carrying an unpaid balance.',
          successMetric: 'Highest-interest balance reduced to zero with zero new late fees.',
          firstWeekMove: 'List every balance, APR, and minimum on one sheet and set autopay minimums.',
          quarterPlan: {
            q1: 'Stop new card balance growth, call lenders to lower rates, automate target extra pay.',
            q2: 'Apply tax refunds/bonuses directly against the highest-interest debt.',
            q3: 'Roll paid-off minimums immediately onto the next remaining balance.',
            q4: 'Redirect the freed monthly payoff straight into emergency savings or investing.'
          },
          actions: [
            { id: 'fin-cd-1', quarter: 'Q1', kind: 'foundation', headline: 'Rank all debts highest-APR first and automate minimums plus one fixed extra payment.', cadence: 'Q1 · 45 min setup', metric: '1 automated payoff plan' },
            { id: 'fin-cd-2', quarter: 'Q2', kind: 'execution', headline: 'Switch daily spending to debit/cash while applying every windfall to principal.', cadence: 'Q2–Q3 · Ongoing', metric: 'Zero new high-APR spend' },
            { id: 'fin-cd-3', quarter: 'Q4', kind: 'milestone', headline: 'Clear target balance and reroute that exact monthly payment into wealth building.', cadence: 'Q4 · Milestone', metric: 'Highest-APR debt = 0' }
          ]
        },
        {
          id: 'fin-invest-monthly',
          label: 'Automate monthly long-term investing',
          summary: 'Let compounding work quietly without timing the market.',
          targetPlaceholder: 'e.g. Invest ₹25K / month automatically',
          effort: 'light',
          strengthMatches: ['analytical', 'budget-discipline', 'consistency'],
          stopDoing: 'Checking prices every day or stalling on idle cash waiting for a dip.',
          successMetric: '12 consecutive automated monthly contributions at your target savings rate.',
          firstWeekMove: 'Pick a simple diversified allocation and set your recurring payday investment date.',
          quarterPlan: {
            q1: 'Write a 1-paragraph investing rule and automate your first steady monthly deposit.',
            q2: 'Max out tax-advantaged / employer-matched contributions before extras.',
            q3: 'Ignore headlines—step up monthly contribution by 5–10% if income rose.',
            q4: 'Rebalance once in December if allocation drifted meaningfully.'
          },
          actions: [
            { id: 'fin-im-1', quarter: 'Q1', kind: 'foundation', headline: 'Set a fixed automated monthly investment into low-cost diversified funds on payday.', cadence: 'Monthly · Automated', metric: '12 / 12 deposits' },
            { id: 'fin-im-2', quarter: 'Q2', kind: 'execution', headline: 'Capture full tax-saving / employer match limits and pre-commit 50% of any raise.', cadence: 'Q2 · Rule setup', metric: 'Zero missed tax benefit' },
            { id: 'fin-im-3', quarter: 'Q4', kind: 'milestone', headline: 'Run one calm annual rebalance in December—skip emotional mid-year tinkering.', cadence: 'Q4 · 30 min', metric: 'Portfolio on target split' }
          ]
        },
        {
          id: 'fin-savings-rate',
          label: 'Cut quiet leaks & raise savings rate',
          summary: 'Keep significantly more of your current income effortlessly.',
          targetPlaceholder: 'e.g. Raise savings rate from 15% to 25%',
          effort: 'medium',
          strengthMatches: ['budget-discipline', 'analytical'],
          stopDoing: 'Tracking every tiny coffee instead of fixing the 3 biggest fixed/lifestyle leaks.',
          successMetric: 'Verified +5% to +10% jump in average monthly savings rate across 2027.',
          firstWeekMove: 'Pull your last 90 days of statements and circle your top 3 low-joy expenses.',
          quarterPlan: {
            q1: 'Identify top 3 spending leaks and split income into Bills / Savings / Guilt-Free Fun.',
            q2: 'Renegotiate one major annual bill (insurance, telecom, rent/loan terms).',
            q3: 'Hold your savings rate steady while keeping pre-budgeted fun money guilt-free.',
            q4: 'Calculate full-year savings rate vs 2026 baseline to lock your new normal.'
          },
          actions: [
            { id: 'fin-sr-1', quarter: 'Q1', kind: 'foundation', headline: 'Audit 90 days of statements once and trim your top 3 low-value recurring leaks.', cadence: 'Q1 · 1 hr', metric: 'Top 3 leaks eliminated' },
            { id: 'fin-sr-2', quarter: 'Q2', kind: 'execution', headline: 'Separate a weekly fun-money allowance and renegotiate 1 major annual bill.', cadence: 'Q2 · 1 hr + weekly', metric: 'Fixed bills lowered' },
            { id: 'fin-sr-3', quarter: 'Q4', kind: 'milestone', headline: 'Compare 2027 average monthly savings rate against 2026 to lock the new floor.', cadence: 'Q4 · 30 min', metric: '+5–10% savings rate' }
          ]
        }
      ]
    },
    {
      id: 'growth',
      label: 'Personal Growth',
      shortLabel: 'Growth',
      group: 'Work',
      tag: 'GRW',
      description: 'Focus, reading, daily boundaries, learning, and clear thinking.',
      defaultScore: 6,
      stages: [
        { id: 'noisy', label: 'Scattered / high screen noise', hint: 'Hard to finish books or deep work' },
        { id: 'inconsistent', label: 'Starting well, drifting fast', hint: 'Good intentions fade after 2 weeks' },
        { id: 'focused', label: 'Ready to go deep on 1 skill', hint: 'Solid habits, want intellectual growth' },
        { id: 'reflective', label: 'Seeking clarity & calm pace', hint: 'Optimizing boundaries & judgment' }
      ],
      frictions: [
        {
          id: 'screen-loop',
          label: 'Auto-pilot phone scrolling',
          quote: 'I pick up my phone without thinking',
          stopDoing: 'Starting or ending every day staring at algorithm feeds in bed.',
          tacticalFix: 'Keep a book next to your pillow and put social apps off your home screen.'
        },
        {
          id: 'too-broad',
          label: 'Buying 10 books/courses at once',
          quote: 'I buy books and courses I never finish',
          stopDoing: 'Starting a new curiosity every week and finishing none.',
          tacticalFix: 'Finish 1 active book or mini-project completely before buying the next.'
        },
        {
          id: 'no-bookends',
          label: 'Work bleeding into every evening',
          quote: 'Work spills into every evening',
          stopDoing: 'Answering non-urgent pings after dinner with zero shutdown ritual.',
          tacticalFix: 'Use a 5-minute evening shutdown (list tomorrow’s top 2 items, close laptop).'
        },
        {
          id: 'no-reflection',
          label: 'Running on autopilot all year',
          quote: 'The months go by on autopilot',
          stopDoing: 'Letting months blur together without reviewing what actually worked.',
          tacticalFix: 'Write 4 crisp lines every Friday: win, drain, lesson, next week’s priority.'
        }
      ],
      presets: [
        {
          id: 'grw-reading',
          label: 'Read deeply & replace mindless scrolling',
          summary: 'Finish great books calmly every month without forcing speed.',
          targetPlaceholder: 'e.g. Finish 15 books & 20 min reading/night',
          effort: 'light',
          strengthMatches: ['deep-focus', 'quick-learner', 'consistency'],
          stopDoing: 'Forcing yourself to finish dull books or scrolling feeds right before sleep.',
          successMetric: '12–18 finished books + consistent screen-free evening wind-down.',
          firstWeekMove: 'Pick 1 gripping book, place it on your pillow, and read 15 pages tonight.',
          quarterPlan: {
            q1: 'Queue 6 tempting books and replace 20 min of evening phone scrolling daily.',
            q2: 'Add a 3-line takeaway note after each finished book to retain ideas.',
            q3: 'Mix practical learning reads with pure fiction/biography for enjoyment.',
            q4: 'Review your top 3 ideas of the year that actually changed your behavior.'
          },
          actions: [
            { id: 'grw-rd-1', quarter: 'Q1', kind: 'foundation', headline: 'Swap 20 min of bedtime phone feeds for a real book kept beside your bed.', cadence: 'Nightly · 20 min', metric: '5+ nights / week' },
            { id: 'grw-rd-2', quarter: 'Q2', kind: 'execution', headline: 'Maintain a queue of 6 books and quit dull reads guilt-free at page 50.', cadence: 'Per book', metric: '1+ book / month' },
            { id: 'grw-rd-3', quarter: 'Q4', kind: 'milestone', headline: 'Save 3 action ideas per book and apply your top 3 lessons in real life.', cadence: 'Per finished book', metric: 'Ideas turned to action' }
          ]
        },
        {
          id: 'grw-focus',
          label: 'Reclaim deep focus & cut screen noise',
          summary: 'Own your attention before alerts and feeds claim it.',
          targetPlaceholder: 'e.g. Cut phone time 30% + 90m focus/day',
          effort: 'light',
          strengthMatches: ['deep-focus', 'analytical'],
          stopDoing: 'Keeping every noisy app notification active all day long.',
          successMetric: 'Daily distraction-free focus block + measurable drop in idle screen time.',
          firstWeekMove: 'Disable non-human notifications and move distracting apps off your home screen.',
          quarterPlan: {
            q1: 'Purge alerts/newsletters and protect the first 60 min of mornings screen-free.',
            q2: 'Run one daily 90-min deep block with phone parked in another room.',
            q3: 'Batch email/news/social checks into 2–3 calm scheduled windows.',
            q4: 'Track reclaimed hours and invest them into rest, hobbies, or key work.'
          },
          actions: [
            { id: 'grw-fc-1', quarter: 'Q1', kind: 'foundation', headline: 'Silence non-human notifications and remove top 2 time-sink apps from home screen.', cadence: 'Q1 · 30 min purge', metric: 'Quieter phone baseline' },
            { id: 'grw-fc-2', quarter: 'Q2', kind: 'execution', headline: 'Protect 1 daily 60–90 min focus block with your phone in another room.', cadence: 'Weekdays · 60–90 min', metric: '5 deep blocks / week' },
            { id: 'grw-fc-3', quarter: 'Q3', kind: 'milestone', headline: 'Check screen-time trends monthly and trim your top remaining leak.', cadence: 'Monthly · 10 min', metric: '-25% to -30% screen time' }
          ]
        },
        {
          id: 'grw-boundaries',
          label: 'Build calm weekday routines & boundaries',
          summary: 'End chronic reactivity with simple start/stop bookends.',
          targetPlaceholder: 'e.g. Laptop closed by 7 PM on 4+ weekdays',
          effort: 'light',
          strengthMatches: ['consistency', 'resilience'],
          stopDoing: 'Sliding straight from bed into Slack/email and working until exhausted.',
          successMetric: 'Consistent morning launch + evening cutoff holding across busy months.',
          firstWeekMove: 'Set an automatic Do Not Disturb schedule and try a 5-min evening shutdown tonight.',
          quarterPlan: {
            q1: 'Define 3 clear rules: morning start, work cutoff, and one protected rest evening.',
            q2: 'Write tomorrow’s top 2 priorities before closing your laptop each day.',
            q3: 'Hold firm boundaries during one peak busy sprint without collapsing.',
            q4: 'Keep calm rhythms strong into 2028 so burnout never resets your gains.'
          },
          actions: [
            { id: 'grw-bd-1', quarter: 'Q1', kind: 'foundation', headline: 'Set automatic evening Do Not Disturb hours and protect 20 calm morning minutes.', cadence: 'Daily bookend', metric: 'Calm mornings locked' },
            { id: 'grw-bd-2', quarter: 'Q2', kind: 'execution', headline: 'Close workdays with a 5-min shutdown listing tomorrow’s top 2 actions.', cadence: 'Weekdays · 5 min', metric: 'Clear mental off-switch' },
            { id: 'grw-bd-3', quarter: 'Q3', kind: 'milestone', headline: 'Guard 1 full guilt-free evening or morning weekly with zero productivity tasks.', cadence: 'Weekly · Protected', metric: 'Consistent recovery' }
          ]
        }
      ]
    },
    {
      id: 'relationships',
      label: 'Romance & Partner',
      shortLabel: 'Romance',
      group: 'Relationships',
      tag: 'REL',
      description: 'Partner closeness, quality time, honest talks, or intentional dating.',
      defaultScore: 6,
      stages: [
        { id: 'dating', label: 'Single / dating intentionally', hint: 'Seeking genuine values fit' },
        { id: 'busy-couple', label: 'Busy couple, less spark', hint: 'Routines crowded quality time' },
        { id: 'friction', label: 'Good bond, recurring friction', hint: 'Want smoother, honest talks' },
        { id: 'strong-pair', label: 'Strong, building future', hint: 'Aligning next-year vision' }
      ],
      frictions: [
        {
          id: 'leftover-time',
          forStages: COUPLE_STAGES,
          label: 'Giving each other leftover energy',
          quote: 'We only get each other when we\'re tired',
          stopDoing: 'Only connecting after chores, late work, and exhausted scrolling.',
          tacticalFix: 'Book one sacred phone-free date block before the rest of the week fills up.'
        },
        {
          id: 'avoided-talks',
          forStages: COUPLE_STAGES,
          label: 'Letting small hurts pile up',
          quote: 'I let small hurts slide until they pile up',
          stopDoing: 'Staying quiet for weeks then exploding over something tiny.',
          tacticalFix: 'Hold one calm 20-min weekly check-in to clear small friction kindly.'
        },
        {
          id: 'app-burnout',
          forStages: SINGLE_STAGES,
          label: 'Endless swiping / low-fit dating',
          quote: 'I swipe for hours and nothing fits',
          stopDoing: 'Spending hours on apps hoping chemistry magically fixes misaligned values.',
          tacticalFix: 'Cap app time at 20 min/day and show up to 1–2 real-world communities.'
        },
        {
          id: 'all-logistics',
          forStages: COUPLE_STAGES,
          label: 'Talking only bills and errands',
          quote: 'We only talk about bills and errands',
          stopDoing: 'Turning every dinner into a household admin meeting.',
          tacticalFix: 'Ban logistics talk during the first hour of date nights.'
        },
        {
          id: 'nervous-talking',
          forStages: SINGLE_STAGES,
          label: 'Nervous talking to new people',
          quote: 'I never know what to say to someone new',
          stopDoing: 'Planning perfect lines in your head while the other person is talking.',
          tacticalFix: 'Once a day, ask someone a follow-up question about what they just told you.'
        },
        {
          id: 'never-asking',
          forStages: SINGLE_STAGES,
          label: 'Waiting instead of asking',
          quote: 'I wait for the right moment and never ask',
          stopDoing: 'Waiting for a sure sign before you suggest meeting.',
          tacticalFix: 'Suggest one clear, easy plan (coffee, Saturday, 5 pm) and take a no kindly.'
        }
      ],
      presets: [
        {
          id: 'rel-dates',
          forStages: COUPLE_STAGES,
          label: 'Protect regular quality & date rituals',
          summary: 'Make closeness intentional instead of an afterthought.',
          targetPlaceholder: 'e.g. Bi-weekly date night + 2 weekend escapes',
          effort: 'light',
          strengthMatches: ['consistency', 'creative'],
          stopDoing: 'Treating phone-scrolling on the same couch as real quality time.',
          successMetric: 'Regular phone-free dates + 2 planned mini-escapes across 2027.',
          firstWeekMove: 'Pick a shared date idea and lock the next two calendar slots right now.',
          quarterPlan: {
            q1: 'Create a 12-item simple date list and protect a weekly/bi-weekly slot.',
            q2: 'Add one 10-min weekday catch-up ritual (tea/walk) with zero chores talk.',
            q3: 'Take one planned overnight getaway focused on rest and laughter.',
            q4: 'Review favorite shared moments and dream up 2028 plans together.'
          },
          actions: [
            { id: 'rel-dt-1', quarter: 'Q1', kind: 'foundation', headline: 'Put a recurring phone-free date block on the calendar with zero logistics talk.', cadence: 'Bi-weekly · 2 hrs', metric: '24+ real dates in 2027' },
            { id: 'rel-dt-2', quarter: 'Q2', kind: 'execution', headline: 'Anchor one 10-min screen-free daily check-in walk or tea together.', cadence: 'Weekdays · 10 min', metric: 'Daily warm touchpoint' },
            { id: 'rel-dt-3', quarter: 'Q3', kind: 'milestone', headline: 'Plan 1–2 unhurried overnight escapes purely for recharging together.', cadence: 'Q2 & Q4 · Escapes', metric: '2 trips taken' }
          ]
        },
        {
          id: 'rel-communication',
          forStages: COUPLE_STAGES,
          label: 'Build smoother, deeper communication',
          summary: 'Feel heard faster, repair cleanly, and grow genuine trust.',
          targetPlaceholder: 'e.g. Weekly 20-min sync + quick repair rule',
          effort: 'light',
          strengthMatches: ['communication', 'resilience'],
          stopDoing: 'Expecting your partner to mind-read unspoken needs or arguing while flooded.',
          successMetric: 'Zero lingering cold shoulders; weekly honest syncs feel natural and calm.',
          firstWeekMove: 'Agree on one gentle 20-min weekly check-in question: "What felt good or heavy?"',
          quarterPlan: {
            q1: 'Start weekly 20-min calm syncs with one appreciation + one small request.',
            q2: 'Practice a 20-min breather rule whenever talks get tense—always revisit.',
            q3: 'Align openly on shared 2027–2029 priorities (money, home, family, rest).',
            q4: 'Reflect on how repair speed and emotional safety improved over the year.'
          },
          actions: [
            { id: 'rel-cm-1', quarter: 'Q1', kind: 'foundation', headline: 'Run a calm 20-min weekly sync: 1 appreciation, 1 friction cleared early.', cadence: 'Weekly · 20 min', metric: 'Small issues stay small' },
            { id: 'rel-cm-2', quarter: 'Q2', kind: 'execution', headline: 'Adopt a shared pause-and-return rule for heated talks to protect respect.', cadence: 'As needed', metric: 'Cleaner conflict repair' },
            { id: 'rel-cm-3', quarter: 'Q3', kind: 'milestone', headline: 'Sync quarterly on shared money, travel, and personal-space expectations.', cadence: 'Quarterly · 30 min', metric: 'Aligned shared roadmap' }
          ]
        },
        {
          id: 'rel-dating',
          forStages: SINGLE_STAGES,
          label: 'Date intentionally without burnout',
          summary: 'Meet aligned people calmly with clarity on your core values.',
          targetPlaceholder: 'e.g. 2 real-world meetups/mo + values clarity',
          effort: 'medium',
          strengthMatches: ['communication', 'resilience', 'consistency'],
          stopDoing: 'Over-investing in mixed signals or spending late nights doom-swiping.',
          successMetric: 'Grounded dating rhythm built around real-world spaces and clear values.',
          firstWeekMove: 'Write 3 character non-negotiables and set a calm 20-min daily app cap.',
          quarterPlan: {
            q1: 'Clarify core values, refresh honest profile, and join 1 real-world interest group.',
            q2: 'Keep first dates short and low-pressure (coffee/walk) to assess fit cleanly.',
            q3: 'Take guilt-free recharge breaks whenever energy dips; stay consistent offline.',
            q4: 'Invest deeply only where mutual warmth, respect, and effort show up.'
          },
          actions: [
            { id: 'rel-di-1', quarter: 'Q1', kind: 'foundation', headline: 'Write 3 character non-negotiables and cap dating apps at 20 min/day.', cadence: 'Daily boundary', metric: 'Values-led filtering' },
            { id: 'rel-di-2', quarter: 'Q2', kind: 'execution', headline: 'Show up to 1–2 real-world clubs, events, or friend introductions monthly.', cadence: 'Monthly · Offline', metric: 'Organic connections' },
            { id: 'rel-di-3', quarter: 'Q3', kind: 'milestone', headline: 'Default to short coffee/walk first dates and release mixed signals early.', cadence: 'Ongoing rule', metric: 'High energy preserved' }
          ]
        },
        {
          id: 'rel-talk',
          forStages: SINGLE_STAGES,
          label: 'Meet people and get good at talking',
          summary: 'Build ease with new people first, then ask someone out.',
          targetPlaceholder: 'e.g. Ask 3 people for coffee by June',
          effort: 'light',
          strengthMatches: ['quick-learner', 'networking', 'communication'],
          stopDoing: 'Judging yourself by who says yes instead of by whether you showed up and asked.',
          successMetric: 'A weekly group you enjoy, easier conversations, and honest invitations made.',
          firstWeekMove: 'List 3 weekly groups or classes near you and book one trial.',
          quarterPlan: {
            q1: 'Join one weekly group or class and ask one follow-up question in every conversation.',
            q2: 'Turn good conversations into a coffee or walk, with a clear day and place.',
            q3: 'Keep the weekly group and invite someone you feel comfortable with on a date.',
            q4: 'Look back at what felt natural, and give time to the person who gives time back.'
          },
          actions: [
            { id: 'rel-tk-1', quarter: 'Q1', kind: 'foundation', headline: 'Join one weekly group or class where you meet the same people each time.', cadence: 'Weekly · 2 hrs', metric: '10+ sessions attended' },
            { id: 'rel-tk-2', quarter: 'Q2', kind: 'execution', headline: 'Invite one person you enjoy talking to for a short coffee or walk.', cadence: 'Monthly', metric: '3 honest invitations' },
            { id: 'rel-tk-3', quarter: 'Q3', kind: 'milestone', headline: 'Ask someone you feel comfortable with on a real date, and take any answer kindly.', cadence: 'When it feels mutual', metric: 'You asked, whatever the answer' }
          ]
        }
      ]
    },
    {
      id: 'family',
      label: 'Family',
      shortLabel: 'Family',
      group: 'Relationships',
      tag: 'FAM',
      description: 'Parents, siblings, kids, and showing up for them consistently.',
      defaultScore: 7,
      stages: [
        { id: 'drifting', label: 'Drifting from busy weeks', hint: 'Months slip between real talks' },
        { id: 'distracted', label: 'In touch, often distracted', hint: 'Present physically, mind elsewhere' },
        { id: 'warm', label: 'Close, wanting traditions', hint: 'Good bond, want deeper memories' },
        { id: 'boundaries', label: 'Need kinder boundaries', hint: 'Giving a lot, feeling drained' }
      ],
      frictions: [
        {
          id: 'calendar-drift',
          label: 'Waiting for free time to call',
          quote: 'I\'ll call them when things calm down',
          stopDoing: 'Assuming "I will call when work slows down" actually happens.',
          tacticalFix: 'Lock one repeating weekly catch-up slot directly on your calendar.'
        },
        {
          id: 'phone-presence',
          label: 'Half-listening with phone nearby',
          quote: 'I\'m there, but my phone has half my attention',
          stopDoing: 'Checking notifications during dinners or family conversations.',
          tacticalFix: 'Leave your phone charging in another room during key meals and visits.'
        },
        {
          id: 'old-roles',
          label: 'Same old arguments at home',
          quote: 'We keep having the same argument',
          stopDoing: 'Reacting in the moment to the same trigger every time it comes up.',
          tacticalFix: 'Raise the topic once, calmly, at a quiet time, not in the middle of it.'
        },
        {
          id: 'no-boundaries',
          label: 'Saying yes then feeling resentful',
          quote: 'I say yes, then quietly resent it',
          stopDoing: 'Overcommitting to draining favors out of guilt.',
          tacticalFix: 'Pause 24 hours before big commitments and state warmly what you can do.'
        }
      ],
      presets: [
        {
          id: 'fam-rhythm',
          label: 'Protect a steady weekly catch-up rhythm',
          summary: 'Make time for parents, siblings, and kids before months vanish.',
          targetPlaceholder: 'e.g. 1 real call/visit per week + 2 trips home',
          effort: 'light',
          strengthMatches: ['consistency', 'communication'],
          stopDoing: 'Relying only on quick forwarded memes or holiday messages to stay close.',
          successMetric: '50+ meaningful calls or visits with your family across 2027.',
          firstWeekMove: 'List the family members you want to stay close to and put this Sunday’s first call on the calendar.',
          quarterPlan: {
            q1: 'Set a rotating family call list and calendar all key birthdays/milestones.',
            q2: 'Keep weekly calls steady and lock one meaningful in-person visit.',
            q3: 'Reach out to 1–2 relatives you have drifted from.',
            q4: 'Close the year with a warm shared gathering or simple family tradition.'
          },
          actions: [
            { id: 'fam-rh-1', quarter: 'Q1', kind: 'foundation', headline: 'Put all key family milestones on calendar + rotate 1 real call weekly.', cadence: 'Weekly · 30 min', metric: '1 real chat / week' },
            { id: 'fam-rh-2', quarter: 'Q2', kind: 'execution', headline: 'Keep family meals and visits strictly phone-free with undivided listening.', cadence: 'Daily / visits', metric: 'Zero table scrolling' },
            { id: 'fam-rh-3', quarter: 'Q3', kind: 'milestone', headline: 'Plan 2 intentional in-person visits or reunions before calendars fill up.', cadence: 'Q2–Q4 · Scheduled', metric: '2 real visits locked' }
          ]
        },
        {
          id: 'fam-boundaries',
          label: 'Show up with kind, healthy boundaries',
          summary: 'Stay deeply caring without draining yourself or simmering quietly.',
          targetPlaceholder: 'e.g. Clear weekend rest & honest check-ins',
          effort: 'light',
          strengthMatches: ['communication', 'resilience'],
          stopDoing: 'Over-explaining, rescuing every problem, or hiding exhaustion behind forced yeses.',
          successMetric: 'Fewer resentment spikes and calmer, mutually respectful family rhythms.',
          firstWeekMove: 'Identify 1 recurring obligation that drains you and write a warm, short boundary.',
          quarterPlan: {
            q1: 'Adopt a 24-hour pause before agreeing to major favors or weekend requests.',
            q2: 'Address one repeating friction calmly with clear expectations.',
            q3: 'Invest more time with mutual energizers; protect recovery space.',
            q4: 'Review which relationships felt warmer once expectations turned honest.'
          },
          actions: [
            { id: 'fam-bd-1', quarter: 'Q1', kind: 'foundation', headline: 'Pause 24 hours before saying yes to major favors or packed weekend asks.', cadence: 'Ongoing rule', metric: 'Zero guilt-driven yeses' },
            { id: 'fam-bd-2', quarter: 'Q2', kind: 'execution', headline: 'Have one calm, honest expectation conversation where friction keeps repeating.', cadence: 'Q2 · 1 chat', metric: 'Expectations clarified' },
            { id: 'fam-bd-3', quarter: 'Q3', kind: 'milestone', headline: 'Protect 1 recharge slot weekly so giving to family stays warm.', cadence: 'Weekly · Protected', metric: 'Energy stays sustainable' }
          ]
        },
        {
          id: 'fam-traditions',
          label: 'Create family traditions & memories',
          summary: 'Turn ordinary time together into moments everyone remembers.',
          targetPlaceholder: 'e.g. Monthly family day + 1 family trip',
          effort: 'medium',
          strengthMatches: ['creative', 'consistency'],
          stopDoing: 'Spending family time only on errands, screens, and chores.',
          successMetric: '12 planned family days and 1 trip or celebration everyone enjoyed.',
          firstWeekMove: 'Ask your family what they would love to do together and pick one date.',
          quarterPlan: {
            q1: 'Agree on one simple monthly family ritual (meal, game night, outing).',
            q2: 'Keep the ritual going and start a shared photo album for the year.',
            q3: 'Plan and take one family trip or day out together.',
            q4: 'End the year with a family look-back and pick next year\'s tradition.'
          },
          actions: [
            { id: 'fam-tr-1', quarter: 'Q1', kind: 'foundation', headline: 'Start one monthly family ritual everyone agrees on (meal, game, outing).', cadence: 'Monthly · 2–3 hrs', metric: '12 family days' },
            { id: 'fam-tr-2', quarter: 'Q2', kind: 'execution', headline: 'Keep a shared family photo album and add to it after each ritual.', cadence: 'Monthly · 10 min', metric: '1 album for 2027' },
            { id: 'fam-tr-3', quarter: 'Q3', kind: 'milestone', headline: 'Take one family trip or day out that everyone helped plan.', cadence: 'Q3 · Plan once', metric: '1 trip taken' }
          ]
        }
      ]
    },
    {
      id: 'friends',
      label: 'Friends & Social Circle',
      shortLabel: 'Friends',
      group: 'Relationships',
      tag: 'FRD',
      description: 'Close friends, new connections, and showing up for each other.',
      defaultScore: 6,
      stages: [
        { id: 'faded', label: 'Friendships faded with time', hint: 'Few people I talk to regularly' },
        { id: 'small-circle', label: 'Small circle, rarely meet', hint: 'Mostly texts, few real meetups' },
        { id: 'new-city', label: 'New place / want new friends', hint: 'Starting a circle from scratch' },
        { id: 'solid', label: 'Good circle, want deeper bonds', hint: 'Ready to host and plan more' }
      ],
      frictions: [
        {
          id: 'vague-plans',
          label: 'Plans to meet with no date set',
          quote: 'We keep saying we\'ll meet, and never do',
          stopDoing: 'Ending chats with vague "we should catch up" promises and no date.',
          tacticalFix: 'Always offer two specific days and a place before the chat ends.'
        },
        {
          id: 'over-hosting',
          label: 'Perfectionism stopping meetups',
          quote: 'I wait until I can host it perfectly',
          stopDoing: 'Delaying invites until your home or schedule feels spotless.',
          tacticalFix: 'Host casual coffee, walk, or simple potluck hangouts with zero fuss.'
        },
        {
          id: 'always-initiating',
          label: 'Feeling like I always reach out first',
          quote: 'If I don\'t reach out, nobody does',
          stopDoing: 'Keeping score of who texted first and letting good friendships go quiet.',
          tacticalFix: 'Pick your 5 people and reach out on a rhythm, without counting.'
        },
        {
          id: 'shy-start',
          label: 'Awkward meeting new people',
          quote: 'I find it awkward to make new friends',
          stopDoing: 'Waiting for friendships to happen on their own as an adult.',
          tacticalFix: 'Join one weekly group (sport, class, club) where the same faces show up.'
        }
      ],
      presets: [
        {
          id: 'frd-reconnect',
          label: 'Reconnect & host warm gatherings',
          summary: 'Revive valued friendships and become a calm connector.',
          targetPlaceholder: 'e.g. Host 4 simple dinners + reconnect with 6 friends',
          effort: 'light',
          strengthMatches: ['networking', 'communication', 'creative'],
          stopDoing: 'Sending vague "we should catch up soon" texts with no actual date.',
          successMetric: '4 relaxed gatherings hosted and 6+ distant friendships revived.',
          firstWeekMove: 'Message 2 friends you miss with two specific coffee/walk time options.',
          quarterPlan: {
            q1: 'Shortlist 6 people to reconnect with and host 1 low-stress coffee or meal.',
            q2: 'Meet 2 revived friends in person and keep 2 go-to easy hosting menus.',
            q3: 'Lock a seasonal gathering date at the end of the previous meetup.',
            q4: 'Host one warm year-end dinner or outdoor outing anchoring your circle.'
          },
          actions: [
            { id: 'frd-rc-1', quarter: 'Q1', kind: 'foundation', headline: 'Message 1 distant friend monthly with a concrete date/time instead of vague texts.', cadence: 'Monthly · 10 min', metric: '6+ friends revived' },
            { id: 'frd-rc-2', quarter: 'Q2', kind: 'execution', headline: 'Host one relaxed, no-fuss meal or outing each quarter (potluck or cafe).', cadence: 'Quarterly · 2 hrs', metric: '4 gatherings hosted' },
            { id: 'frd-rc-3', quarter: 'Q4', kind: 'milestone', headline: 'Establish one repeatable annual tradition your circle looks forward to.', cadence: 'Q4 · Anchor event', metric: '1 yearly tradition' }
          ]
        },
        {
          id: 'frd-inner-circle',
          label: 'Keep my closest 5 friends close',
          summary: 'A steady rhythm so your best friendships never go quiet.',
          targetPlaceholder: 'e.g. Talk to each of my 5 people every month',
          effort: 'light',
          strengthMatches: ['consistency', 'communication'],
          stopDoing: 'Only talking to close friends on birthdays or when something goes wrong.',
          successMetric: 'Every one of your 5 closest friends heard from you at least monthly in 2027.',
          firstWeekMove: 'Write down your 5 people and call or voice-note one of them this week.',
          quarterPlan: {
            q1: 'Name your 5 people, save their birthdays, and set a weekly 20-min reach-out slot.',
            q2: 'Meet at least 2 of them in person and ask how you can show up for them.',
            q3: 'Plan one shared day out or short trip with one or two of them.',
            q4: 'Thank each of them for one specific thing they did for you this year.'
          },
          actions: [
            { id: 'frd-ic-1', quarter: 'Q1', kind: 'foundation', headline: 'Block a weekly 20-min reach-out slot and rotate through your 5 closest friends.', cadence: 'Weekly · 20 min', metric: 'Each friend monthly' },
            { id: 'frd-ic-2', quarter: 'Q2', kind: 'execution', headline: 'Meet 2 close friends in person this quarter, phone away, full attention.', cadence: 'Q2 · 2 meetups', metric: '2 real meetups' },
            { id: 'frd-ic-3', quarter: 'Q3', kind: 'milestone', headline: 'Plan one day out or short trip with your closest friends.', cadence: 'Q3 · Plan once', metric: '1 shared trip/day' }
          ]
        },
        {
          id: 'frd-new-circle',
          label: 'Build a new circle where I live',
          summary: 'Meet people through regular shared activities, not luck.',
          targetPlaceholder: 'e.g. 3 new friends I meet without planning it',
          effort: 'medium',
          strengthMatches: ['networking', 'resilience', 'hands-on'],
          stopDoing: 'Trying one-off events and giving up when nobody clicks the first time.',
          successMetric: '1 weekly group you belong to and 3 new friends you meet outside it.',
          firstWeekMove: 'Pick one weekly group near you (sport, class, volunteering) and sign up.',
          quarterPlan: {
            q1: 'Join one weekly group and attend at least 8 times so faces become familiar.',
            q2: 'Invite 2 people from the group for coffee or a meal outside the group.',
            q3: 'Organize one small outing for the people you have met.',
            q4: 'Count the friends you would now call on a bad day, and thank them.'
          },
          actions: [
            { id: 'frd-nc-1', quarter: 'Q1', kind: 'foundation', headline: 'Join one weekly group and show up 8+ times before judging it.', cadence: 'Weekly · Fixed', metric: '8+ sessions attended' },
            { id: 'frd-nc-2', quarter: 'Q2', kind: 'execution', headline: 'Invite 2 people you like from the group for coffee or a meal.', cadence: 'Q2 · 2 invites', metric: '2 one-on-one meetups' },
            { id: 'frd-nc-3', quarter: 'Q3', kind: 'milestone', headline: 'Organize one small outing that brings your new circle together.', cadence: 'Q3 · Host once', metric: '1 outing hosted' }
          ]
        }
      ]
    },
    {
      id: 'health',
      label: 'Body (Physical Health)',
      shortLabel: 'Body',
      group: 'Health',
      tag: 'BDY',
      description: 'Strength, cardio, nutrition, sleep, and regular checkups.',
      defaultScore: 6,
      stages: [
        { id: 'low-energy', label: 'Low energy / inconsistent', hint: '0–1 active days, tired often' },
        { id: 'restarting', label: 'Restarting (1–2 days/wk)', hint: 'Motivated, habit still fragile' },
        { id: 'steady', label: 'Active (3+ days/wk)', hint: 'Routine exists, refining results' },
        { id: 'strong', label: 'Strong, protecting balance', hint: 'Maintaining performance & calm' }
      ],
      frictions: [
        {
          id: 'all-or-nothing',
          label: 'All-or-nothing workouts',
          quote: 'If I miss one workout, I quit for weeks',
          stopDoing: 'Skipping training completely whenever you miss your ideal 60-minute slot.',
          tacticalFix: 'Keep a 20-minute minimum workout ready so busy days never break momentum.'
        },
        {
          id: 'poor-sleep',
          label: 'Late nights draining next day',
          quote: 'I stay up late and pay for it next day',
          stopDoing: 'Letting evening scrolling silently push bedtime back by 60–90 minutes.',
          tacticalFix: 'Set a firm 45-minute wind-down alarm and charge your phone outside reach.'
        },
        {
          id: 'diet-drift',
          label: 'Stress eating / random takeout',
          quote: 'When I\'m stressed, I order whatever is easy',
          stopDoing: 'Relying on willpower at 8 PM when hungry with nothing healthy prepped.',
          tacticalFix: 'Keep 5 fast protein-first weeknight meals stocked so good choices take <15 min.'
        },
        {
          id: 'sitting-all-day',
          label: 'Sitting all day, barely moving',
          quote: 'I sit all day and my back feels it',
          stopDoing: 'Going from desk to sofa to bed with almost no steps in between.',
          tacticalFix: 'Stand up and walk 5 minutes every hour, and take calls on foot.'
        }
      ],
      presets: [
        {
          id: 'hlt-strength',
          label: 'Build consistent strength & physique',
          summary: 'Train 3–4× weekly with clear progression and joint safety.',
          targetPlaceholder: 'e.g. 3 strength sessions/wk for 40+ weeks',
          effort: 'medium',
          strengthMatches: ['consistency', 'resilience'],
          stopDoing: 'Switching workout routines every 2 weeks instead of progressing on core lifts.',
          successMetric: '3 strength sessions/week completed consistently + measurable strength gains.',
          firstWeekMove: 'Pick 3 fixed calendar slots this week and stick to one simple full-body program.',
          quarterPlan: {
            q1: 'Lock 3 consistent weekly slots and log 4–5 core compound movements.',
            q2: 'Add small steady weight or rep increases every 2–3 weeks + 1 lighter week.',
            q3: 'Pair training with 7,500+ daily steps and protein-first main meals.',
            q4: 'Test one proud strength benchmark while entering 2028 pain-free.'
          },
          actions: [
            { id: 'hlt-st-1', quarter: 'Q1', kind: 'foundation', headline: 'Follow one balanced 3-day strength plan on fixed calendar slots for 12 weeks.', cadence: '3× weekly · 45 min', metric: '36 sessions in Q1' },
            { id: 'hlt-st-2', quarter: 'Q2', kind: 'execution', headline: 'Track reps/load on 4 key lifts and take 1 lighter recovery week every 7 weeks.', cadence: 'Per workout · 2 min', metric: 'Steady strength gains' },
            { id: 'hlt-st-3', quarter: 'Q3', kind: 'milestone', headline: 'Complete one personal strength milestone (first pull-up, PR, or 40-wk streak).', cadence: 'Q3–Q4 · Target', metric: '1 concrete PR hit' }
          ]
        },
        {
          id: 'hlt-cardio',
          label: 'Build cardio stamina & endurance',
          summary: 'Upgrade heart health, energy, and running/cycling ease.',
          targetPlaceholder: 'e.g. Run a steady 5K under 30 min in Q3',
          effort: 'medium',
          strengthMatches: ['consistency', 'resilience'],
          stopDoing: 'Going all-out on every run/ride and quitting when it feels miserable.',
          successMetric: '150+ weekly minutes of enjoyable aerobic work + 1 finished event or distance.',
          firstWeekMove: 'Do two easy 25-minute conversational-pace walks or jogs and pick a target event.',
          quarterPlan: {
            q1: 'Build an easy 3×/week stamina habit (pace you can still talk at).',
            q2: 'Add one longer weekend session and pick a realistic Q3/Q4 distance.',
            q3: 'Add 1 slightly faster session a week while keeping joints comfortable.',
            q4: 'Complete your target 5K, 10K, hike, or ride feeling strong and uninjured.'
          },
          actions: [
            { id: 'hlt-ca-1', quarter: 'Q1', kind: 'foundation', headline: 'Complete 3 easy conversational-pace cardio sessions weekly to build stamina.', cadence: '3× weekly · 30 min', metric: '150+ active min/wk' },
            { id: 'hlt-ca-2', quarter: 'Q2', kind: 'execution', headline: 'Add one weekend long session plus 10-min ankle/hip mobility post-workout.', cadence: 'Weekly · Weekend', metric: 'Pain-free volume bump' },
            { id: 'hlt-ca-3', quarter: 'Q3', kind: 'milestone', headline: 'Register for and finish one concrete endurance target (5K, 10K, trek, or ride).', cadence: 'Q3–Q4 · Event', metric: '1 event finished' }
          ]
        },
        {
          id: 'hlt-recomp',
          label: 'Lean fitness & sustainable nutrition',
          summary: 'Improve body composition and energy without punishing crash diets.',
          targetPlaceholder: 'e.g. Lose 6 kg steadily while keeping strength',
          effort: 'medium',
          strengthMatches: ['budget-discipline', 'consistency', 'analytical'],
          stopDoing: 'Starting extreme low-calorie diets that trigger rebound binges every month.',
          successMetric: 'Steady waist/weight trend down, strong workouts, and 80/20 food consistency.',
          firstWeekMove: 'Stock 5 simple high-protein breakfasts/dinners and record a calm starting baseline.',
          quarterPlan: {
            q1: 'Establish 3× strength, 7.5K+ daily steps, and protein at 2 main meals daily.',
            q2: 'Trim liquid calories and unplanned snacks; review bi-weekly waist trend.',
            q3: 'Hold sustainable pace through travel using simple protein + walk defaults.',
            q4: 'Transition calmly into athletic maintenance rather than rebounding.'
          },
          actions: [
            { id: 'hlt-rc-1', quarter: 'Q1', kind: 'foundation', headline: 'Build 5 repeatable high-protein weeknight meals and hit a daily step floor.', cadence: 'Daily meals + steps', metric: '7,500–10K steps/day' },
            { id: 'hlt-rc-2', quarter: 'Q2', kind: 'execution', headline: 'Pair 3× strength training with bi-weekly trend checks (ignore single-day scale).', cadence: 'Bi-weekly · 5 min', metric: 'Consistent trend line' },
            { id: 'hlt-rc-3', quarter: 'Q4', kind: 'milestone', headline: 'Consolidate target body composition into an easy, maintainable 80/20 routine.', cadence: 'Q4 · Sustain', metric: 'Maintenance locked' }
          ]
        },
        {
          id: 'hlt-sleep-calm',
          label: 'Fix sleep, energy & checkups',
          summary: 'Restore daily baseline energy and know your health numbers.',
          targetPlaceholder: 'e.g. 7.5h sleep 6 nights/wk + annual labs',
          effort: 'light',
          strengthMatches: ['consistency', 'resilience', 'analytical'],
          stopDoing: 'Postponing overdue doctor/dental checks and sacrificing sleep for late scrolling.',
          successMetric: 'Consistent sleep window + all annual labs done + steadier daily energy.',
          firstWeekMove: 'Book overdue annual bloodwork/dental visits and set a 45-min bedtime alarm.',
          quarterPlan: {
            q1: 'Clear overdue preventive labs/dental checks and lock a 30-min bedtime window.',
            q2: 'Act on 1–2 flagged lab/doctor notes with simple daily hydration or food habits.',
            q3: 'Protect a daily 10-min morning daylight or screen-free outdoor walk.',
            q4: 'Compare energy and health numbers against Q1 and pre-book 2028 checkups.'
          },
          actions: [
            { id: 'hlt-sc-1', quarter: 'Q1', kind: 'foundation', headline: 'Complete annual physical, blood panel, dental, and eye checks in Q1.', cadence: 'Q1 · Schedule once', metric: 'All baseline labs saved' },
            { id: 'hlt-sc-2', quarter: 'Q1', kind: 'execution', headline: 'Protect a consistent 7.5h sleep window with phone docked out of reach nightly.', cadence: '5–6 nights / week', metric: 'Steady wake time' },
            { id: 'hlt-sc-3', quarter: 'Q3', kind: 'milestone', headline: 'Add a 10-min morning daylight walk daily and retest flagged lab numbers by Q4.', cadence: 'Daily · 10 min', metric: 'Numbers improved' }
          ]
        }
      ]
    },
    {
      id: 'mind',
      label: 'Mind (Mental Health & Calm)',
      shortLabel: 'Mind',
      group: 'Health',
      tag: 'MND',
      description: 'Stress, mood, rest, a quieter head, and asking for help when needed.',
      defaultScore: 6,
      stages: [
        { id: 'overwhelmed', label: 'Overwhelmed most days', hint: 'Head always busy, hard to switch off' },
        { id: 'up-down', label: 'Good days and bad days', hint: 'Calm comes and goes' },
        { id: 'coping', label: 'Coping, want real tools', hint: 'Managing, but not thriving' },
        { id: 'steady-mind', label: 'Mostly calm, want to protect it', hint: 'Keeping a good baseline' }
      ],
      frictions: [
        {
          id: 'stress-overload',
          label: 'Chronic desk tension & mental load',
          quote: 'My shoulders and head are always tense',
          stopDoing: 'Working straight through lunch with zero outdoor light or breathing breaks.',
          tacticalFix: 'Anchor a 10-minute post-lunch outdoor walk without headphones every weekday.'
        },
        {
          id: 'overthinking',
          label: 'Replaying the same worries',
          quote: 'I keep replaying the same worries at night',
          stopDoing: 'Carrying every worry in your head with nowhere to put it down.',
          tacticalFix: 'Spend 5 minutes writing worries down before bed, with one next step each.'
        },
        {
          id: 'never-off',
          label: 'Never really switching off',
          quote: 'Even on weekends my mind is at work',
          stopDoing: 'Checking work messages on days off "just to stay on top of things".',
          tacticalFix: 'Turn off work notifications from Friday evening to Monday morning.'
        },
        {
          id: 'going-it-alone',
          label: 'Handling everything alone',
          quote: 'I don\'t tell anyone when I\'m struggling',
          stopDoing: 'Waiting until things get bad before talking to anyone.',
          tacticalFix: 'Name one person (or a counsellor) you will talk to when a week feels heavy.'
        }
      ],
      presets: [
        {
          id: 'mnd-daily-calm',
          label: 'Build a daily calm habit',
          summary: 'A short daily practice that lowers stress before it builds up.',
          targetPlaceholder: 'e.g. 10 minutes of quiet, 5 days a week',
          effort: 'light',
          strengthMatches: ['consistency', 'deep-focus'],
          stopDoing: 'Waiting for a holiday to finally relax.',
          successMetric: '10 calm minutes on 5+ days a week and a lower weekly stress score.',
          firstWeekMove: 'Pick one fixed time and do 10 minutes of breathing, a walk, or quiet sitting.',
          quarterPlan: {
            q1: 'Do 10 calm minutes at the same time 5 days a week and rate stress weekly (1–10).',
            q2: 'Add a 2-minute breathing reset before hard meetings or calls.',
            q3: 'Keep the habit through busy weeks with a 3-minute minimum version.',
            q4: 'Compare your weekly stress scores with Q1 and keep what worked.'
          },
          actions: [
            { id: 'mnd-dc-1', quarter: 'Q1', kind: 'foundation', headline: 'Do 10 calm minutes (breathing, walk, or quiet) at a fixed time 5 days a week.', cadence: '5× weekly · 10 min', metric: '60+ sessions in Q1' },
            { id: 'mnd-dc-2', quarter: 'Q2', kind: 'execution', headline: 'Rate your stress 1–10 every Sunday and note what raised or lowered it.', cadence: 'Weekly · 3 min', metric: 'Stress trend tracked' },
            { id: 'mnd-dc-3', quarter: 'Q3', kind: 'milestone', headline: 'Hold the habit through your busiest month using a 3-minute minimum.', cadence: 'Q3 · Busy season', metric: 'No 2-day gaps' }
          ]
        },
        {
          id: 'mnd-switch-off',
          label: 'Switch off properly after work',
          summary: 'Clear evenings and weekends so your mind actually rests.',
          targetPlaceholder: 'e.g. No work messages after 8 PM or on Sundays',
          effort: 'light',
          strengthMatches: ['communication', 'consistency'],
          stopDoing: 'Answering non-urgent work messages late at night and on days off.',
          successMetric: 'Work-free evenings 4+ nights a week and fully offline Sundays.',
          firstWeekMove: 'Set work notifications to stop at a fixed hour and tell your team.',
          quarterPlan: {
            q1: 'Set a fixed work cut-off time and a 5-minute shutdown routine.',
            q2: 'Protect one fully offline day each week.',
            q3: 'Take one real holiday with no work apps on your phone.',
            q4: 'Review how rested you feel and keep the boundaries that helped most.'
          },
          actions: [
            { id: 'mnd-so-1', quarter: 'Q1', kind: 'foundation', headline: 'Stop work notifications at a fixed hour and close the day with a 5-min shutdown.', cadence: 'Daily · 5 min', metric: '4+ work-free evenings/wk' },
            { id: 'mnd-so-2', quarter: 'Q2', kind: 'execution', headline: 'Keep one day each week fully free of work messages and email.', cadence: 'Weekly · 1 day', metric: '1 offline day/week' },
            { id: 'mnd-so-3', quarter: 'Q3', kind: 'milestone', headline: 'Take one holiday of 4+ days with work apps removed from your phone.', cadence: 'Q3 · Once', metric: '1 real break taken' }
          ]
        },
        {
          id: 'mnd-support',
          label: 'Talk it out and get support',
          summary: 'Stop carrying everything alone and build real support.',
          targetPlaceholder: 'e.g. Monthly talk with a counsellor or trusted friend',
          effort: 'medium',
          strengthMatches: ['communication', 'resilience'],
          stopDoing: 'Telling everyone you are "fine" while quietly struggling.',
          successMetric: 'A regular person or professional you talk to, and fewer heavy weeks.',
          firstWeekMove: 'Write down 2 people you trust and one thing that has been weighing on you.',
          quarterPlan: {
            q1: 'Choose your support (friend, family, counsellor) and have the first honest talk.',
            q2: 'Keep a monthly check-in and a 5-minute nightly worry list.',
            q3: 'Notice your early warning signs and write what helps on a small card.',
            q4: 'Look back at the year and thank the people who helped.'
          },
          actions: [
            { id: 'mnd-sp-1', quarter: 'Q1', kind: 'foundation', headline: 'Pick one trusted person or a counsellor and have the first honest talk.', cadence: 'Q1 · Once', metric: '1 support person' },
            { id: 'mnd-sp-2', quarter: 'Q2', kind: 'execution', headline: 'Keep a monthly check-in and write worries down for 5 minutes before bed.', cadence: 'Monthly + nightly', metric: '10+ check-ins' },
            { id: 'mnd-sp-3', quarter: 'Q3', kind: 'milestone', headline: 'Write your early warning signs and what helps on one card you keep close.', cadence: 'Q3 · 20 min', metric: '1 personal plan' }
          ]
        }
      ]
    },
    {
      id: 'purpose',
      label: 'Soul (Purpose & Spirituality)',
      shortLabel: 'Soul',
      group: 'Health',
      tag: 'SOL',
      description: 'Stillness, values, gratitude, faith or meaning, and giving back.',
      defaultScore: 6,
      stages: [
        { id: 'autopilot', label: 'Living mostly on autopilot', hint: 'Rarely pause to zoom out' },
        { id: 'curious', label: 'Curious, no steady practice', hint: 'Want grounding before busy days' },
        { id: 'solo', label: 'Solo practice, want community', hint: 'Missing shared values circle' },
        { id: 'active', label: 'Active, deepening service', hint: 'Giving back more intentionally' }
      ],
      frictions: [
        {
          id: 'noise',
          label: 'Zero quiet time before screens',
          quote: 'My phone is the first thing I check',
          stopDoing: 'Inviting news and messages into your head the second you wake up.',
          tacticalFix: 'Keep 10 quiet morning minutes for breath, prayer, or calm reflection first.'
        },
        {
          id: 'drifting-values',
          label: 'Chasing status over real values',
          quote: 'I chase what looks good, not what matters',
          stopDoing: 'Saying yes to impressive commitments that leave you feeling empty.',
          tacticalFix: 'Audit your calendar quarterly against your top 5 personal values.'
        },
        {
          id: 'sporadic-giving',
          label: 'Meaning to volunteer, never do',
          quote: 'I mean to volunteer, but never do',
          stopDoing: 'Waiting for a wide-open month before helping a cause you care about.',
          tacticalFix: 'Commit to one fixed 2-hour monthly service slot or mentoring call.'
        },
        {
          id: 'isolation',
          label: 'Doing life without real community',
          quote: 'I do life mostly on my own',
          stopDoing: 'Assuming genuine belonging happens online without showing up in person.',
          tacticalFix: 'Visit one welcoming local values/service group consistently for 3 months.'
        }
      ],
      presets: [
        {
          id: 'pur-stillness',
          label: 'Daily stillness, prayer & gratitude',
          summary: 'Start grounded so pressure does not steer your whole day.',
          targetPlaceholder: 'e.g. 10 quiet morning min + weekly thanks note',
          effort: 'light',
          strengthMatches: ['consistency', 'resilience', 'deep-focus'],
          stopDoing: 'Checking feeds and work alerts before taking a single calm breath.',
          successMetric: 'Steadier morning calm and gratitude habit sustained through busy quarters.',
          firstWeekMove: 'Pick 1 quiet chair, leave your phone outside, and sit calmly for 5–10 min tomorrow.',
          quarterPlan: {
            q1: 'Anchor 10 quiet morning minutes in one fixed spot before opening screens.',
            q2: 'Add 1 short evening gratitude note and 1 weekly thank-you text.',
            q3: 'Take one quiet half-day reset away from feeds to zoom out on life.',
            q4: 'Review 12 proud grateful moments from 2027 in December.'
          },
          actions: [
            { id: 'pur-st-1', quarter: 'Q1', kind: 'foundation', headline: 'Protect 10 quiet morning minutes for prayer, breath, or stillness before screens.', cadence: 'Daily · 10 min', metric: 'Grounded daily start' },
            { id: 'pur-st-2', quarter: 'Q2', kind: 'execution', headline: 'Send 1 genuine thank-you message every week to someone who helped you.', cadence: 'Weekly · 3 min', metric: '50 grateful notes' },
            { id: 'pur-st-3', quarter: 'Q3', kind: 'milestone', headline: 'Take one slow silent half-day reset each half-year to realign priorities.', cadence: 'Twice a year', metric: '2 calm life resets' }
          ]
        },
        {
          id: 'pur-service',
          label: 'Serve one cause or community consistently',
          summary: 'Turn values into tangible help beyond yourself.',
          targetPlaceholder: 'e.g. Volunteer 2 hrs/mo or mentor 1 peer',
          effort: 'light',
          strengthMatches: ['networking', 'communication', 'hands-on'],
          stopDoing: 'Spreading sympathy vaguely across ten causes without showing up for one.',
          successMetric: 'Steady monthly service, mentoring, or community contribution all year.',
          firstWeekMove: 'Choose 1 close-to-home cause or mentoring idea and send your first inquiry.',
          quarterPlan: {
            q1: 'Pick 1 convenient local cause or peer to mentor and lock your first session.',
            q2: 'Hold a consistent 2–3 hour monthly rhythm (or modest automated giving).',
            q3: 'Offer one practical skill you already have where it creates outsized help.',
            q4: 'Reflect on impact and invite a friend or family member to join once.'
          },
          actions: [
            { id: 'pur-sv-1', quarter: 'Q1', kind: 'foundation', headline: 'Commit to 1 meaningful local cause, group, or mentoring relationship in Q1.', cadence: 'Q1 · Join once', metric: '1 chosen commitment' },
            { id: 'pur-sv-2', quarter: 'Q2', kind: 'execution', headline: 'Show up for 2–3 hours monthly (or automate steady giving you stand behind).', cadence: 'Monthly · Fixed', metric: '10+ months served' },
            { id: 'pur-sv-3', quarter: 'Q3', kind: 'milestone', headline: 'Contribute one real skill (teaching, organizing, mentoring) to deepen impact.', cadence: 'Q3–Q4 · Skill gift', metric: 'Visible real-world help' }
          ]
        },
        {
          id: 'pur-values',
          label: 'Clarify core values & 3-year compass',
          summary: 'Make calmer decisions anchored in what truly matters to you.',
          targetPlaceholder: 'e.g. Write 1-page compass & prune 2 commitments',
          effort: 'light',
          strengthMatches: ['analytical', 'deep-focus', 'creative'],
          stopDoing: 'Measuring life purely by other people’s expectations or urgent to-do lists.',
          successMetric: 'Written 5-value compass actively guiding your calendar and big yes/no choices.',
          firstWeekMove: 'Draft your top 5 values on half a page with one observable weekly behavior each.',
          quarterPlan: {
            q1: 'Write your 1-page 2027–2029 compass and drop 1 clearly misaligned obligation.',
            q2: 'Audit your last 30 days of calendar time strictly against your top 5 values.',
            q3: 'Try one local values-aligned gathering or study circle for fresh perspective.',
            q4: 'Re-score every domain ahead of 2028 to verify real alignment.'
          },
          actions: [
            { id: 'pur-vl-1', quarter: 'Q1', kind: 'foundation', headline: 'Write your top 5 values with 1 weekly behavior each and cut 1 misaligned task.', cadence: 'Q1 · 45 min', metric: '1-page compass saved' },
            { id: 'pur-vl-2', quarter: 'Q2', kind: 'execution', headline: 'Run a 20-min quarterly calendar check: keep aligned, prune quiet noise.', cadence: 'Quarterly · 20 min', metric: 'Time matches values' },
            { id: 'pur-vl-3', quarter: 'Q3', kind: 'milestone', headline: 'Visit one welcoming community or reflection circle aligned with your values.', cadence: 'Q3 · Attend', metric: 'Fresh grounded circle' }
          ]
        }
      ]
    },
    {
      id: 'fun',
      label: 'Fun & Recreation',
      shortLabel: 'Fun',
      group: 'Fun',
      tag: 'FUN',
      description: 'Intentional travel, creative hobbies, clubs, sports, and pure joy.',
      defaultScore: 5,
      stages: [
        { id: 'all-work', label: 'All work, zero planned breaks', hint: 'Rarely unplug or plan trips' },
        { id: 'ad-hoc', label: 'Random outings, want real trips', hint: 'No travel fund or rhythm' },
        { id: 'unfinished', label: 'Have hobbies, rarely finish', hint: 'Gear sits unused in a closet' },
        { id: 'active-fun', label: 'Ready for flagship joy', hint: 'Planning standout 2027 memories' }
      ],
      frictions: [
        {
          id: 'guilt-rest',
          label: 'Feeling guilty resting or playing',
          quote: 'I feel guilty when I rest or play',
          stopDoing: 'Treating rest, hobbies, and trips as rewards you only earn after burning out.',
          tacticalFix: 'Book breaks and hobby blocks early on your calendar like real commitments.'
        },
        {
          id: 'no-travel-fund',
          label: 'Skipping trips due to cost panic',
          quote: 'Trips feel too expensive, so I skip them',
          stopDoing: 'Trying to pay for big trips out of one month’s salary or credit cards.',
          tacticalFix: 'Divide trip cost by months left into a dedicated automatic travel bucket.'
        },
        {
          id: 'setup-friction',
          label: 'Hobby gear packed away',
          quote: 'My hobby gear is packed away somewhere',
          stopDoing: 'Keeping creative tools buried in drawers where starting feels like a chore.',
          tacticalFix: 'Leave your kit visible and ready so a 20-minute session starts in 30 seconds.'
        },
        {
          id: 'last-minute',
          label: 'Waiting too late to book',
          quote: 'I book too late and miss out',
          stopDoing: 'Deciding holiday plans the week before and paying peak prices.',
          tacticalFix: 'Lock rough dates and leave requests 90+ days early.'
        }
      ],
      presets: [
        {
          id: 'fun-flagship-trip',
          label: 'Take 1 unforgettable flagship trip',
          summary: 'Plan, pre-fund, and enjoy one unhurried trip completely debt-free.',
          targetPlaceholder: 'e.g. 8-day Japan/Europe/hills trip in Q3',
          effort: 'medium',
          strengthMatches: ['analytical', 'budget-discipline'],
          stopDoing: 'Saying "maybe next year" while work claims every leave day.',
          successMetric: '1 fully pre-funded flagship trip completed with zero post-trip debt.',
          firstWeekMove: 'Pick your top destination, rough month, and start one monthly travel bucket.',
          quarterPlan: {
            q1: 'Lock destination, rough budget (+15% buffer), and auto-save monthly.',
            q2: 'Book flights/stays 90+ days early and block real leave on your work calendar.',
            q3: 'Keep itinerary spacious (30% unscheduled) and enjoy fully unplugged.',
            q4: 'Seed the first small deposit for your 2028 trip while memories are fresh.'
          },
          actions: [
            { id: 'fun-ft-1', quarter: 'Q1', kind: 'foundation', headline: 'Set a named travel fund with auto monthly transfer based on real trip cost.', cadence: 'Monthly · Automated', metric: '100% pre-funded budget' },
            { id: 'fun-ft-2', quarter: 'Q2', kind: 'execution', headline: 'Lock time off and book core flights/stays 90+ days early for calm pricing.', cadence: 'Q2 · Book early', metric: 'Leave + tickets confirmed' },
            { id: 'fun-ft-3', quarter: 'Q3', kind: 'milestone', headline: 'Take the trip fully unplugged with 30% of each day left unscheduled.', cadence: 'Q3/Q4 · Enjoy', metric: '1 flagship memory made' }
          ]
        },
        {
          id: 'fun-mini-escapes',
          label: 'Quarterly mini-escapes & local trips',
          summary: 'Recharge every 90 days without big flights or massive budgets.',
          targetPlaceholder: 'e.g. 4 long weekends + 1 day trip / month',
          effort: 'light',
          strengthMatches: ['consistency', 'creative', 'budget-discipline'],
          stopDoing: 'Letting every weekend vanish into errands and recovery from exhaustion.',
          successMetric: '4 seasonal mini-escapes or 8–12 fresh local adventures completed.',
          firstWeekMove: 'Pin 4 appealing spots within 4–6 hours on a map and pick your Q1 weekend.',
          quarterPlan: {
            q1: 'Shortlist 4 affordable getaways and complete Escape #1 before March.',
            q2: 'Book Escape #2 45 days early with work chat completely muted.',
            q3: 'Mix one solo recharge outing and one shared trip with family/friends.',
            q4: 'Complete Escape #4 and build your 2028 wishlist from favorite finds.'
          },
          actions: [
            { id: 'fun-me-1', quarter: 'Q1', kind: 'foundation', headline: 'Map 4–8 nearby towns, trails, or weekend spots and book Q1’s break now.', cadence: 'Q1 · 30 min', metric: 'Shortlist + Q1 locked' },
            { id: 'fun-me-2', quarter: 'Q2', kind: 'execution', headline: 'Take one 2–4 day break every quarter with work notifications silenced.', cadence: 'Quarterly · 2–4 days', metric: '4 unplugged resets' },
            { id: 'fun-me-3', quarter: 'Q3', kind: 'milestone', headline: 'Invite a friend or family member on half your outings to share the stories.', cadence: 'Every other trip', metric: 'Shared adventures built' }
          ]
        },
        {
          id: 'fun-hobby-craft',
          label: 'Commit to one joyful hobby or craft',
          summary: 'Make things, play music/sport, or finish 1 passion project purely for joy.',
          targetPlaceholder: 'e.g. Sketch Sundays & finish 12 pieces',
          effort: 'light',
          strengthMatches: ['creative', 'hands-on', 'deep-focus'],
          stopDoing: 'Pressuring yourself to monetize every enjoyable hobby before starting.',
          successMetric: 'Weekly play sessions + 2–3 finished pieces or a steady local club streak.',
          firstWeekMove: 'Unpack your tools into a visible grab-and-go spot and enjoy 30 min this weekend.',
          quarterPlan: {
            q1: 'Reduce setup friction to zero and lock 1 protected playful slot weekly.',
            q2: 'Swap 30 min of passive evening scrolling twice weekly for hands-on play.',
            q3: 'Complete 1–2 small tangible pieces or join one casual local meetup/class.',
            q4: 'Share or display your favorite 2027 creations purely out of pride.'
          },
          actions: [
            { id: 'fun-hc-1', quarter: 'Q1', kind: 'foundation', headline: 'Keep hobby tools set up visibly so starting any session takes 30 seconds.', cadence: 'Q1 · 20 min setup', metric: 'Zero setup friction' },
            { id: 'fun-hc-2', quarter: 'Q2', kind: 'execution', headline: 'Protect 1–2 relaxed weekly play sessions replacing passive evening feeds.', cadence: 'Weekly · 1–2 hrs', metric: 'Steady creative rhythm' },
            { id: 'fun-hc-3', quarter: 'Q4', kind: 'milestone', headline: 'Finish 2–3 joyful pieces or passion builds—zero perfectionism allowed.', cadence: 'Q3–Q4 · Finish', metric: 'Completed personal work' }
          ]
        }
      ]
    }
  ];

  var DATA = {
    WEEKLY_HOURS: WEEKLY_HOURS,
    STRENGTHS: STRENGTHS,
    OVERALL_BLOCKERS: OVERALL_BLOCKERS,
    THEMES_2027: THEMES_2027,
    TRENDS: TRENDS,
    DOMAINS: DOMAINS
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = DATA;
  } else {
    root.RP = root.RP || {};
    root.RP.DATA = DATA;
  }
})(typeof window !== 'undefined' ? window : globalThis);
