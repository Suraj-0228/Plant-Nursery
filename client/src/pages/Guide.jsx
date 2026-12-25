import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Sun, Droplet, Leaf, Bug, Sparkles, Calendar, HeartHandshake, Eye, ArrowRight, Sprout } from 'lucide-react';

const DIAGNOSES = {
  'Yellowing Leaves': {
    title: 'Yellowing Leaves',
    urgency: 'Moderate — Check Soil Moisture',
    cause: 'Most often caused by overwatering, compacted soil with poor drainage, or a mild nitrogen deficiency.',
    solution:
      'Pause watering and allow the top 2 inches of potting mix to dry out. Confirm the pot has open drainage holes and empty any standing water from the saucer. Feed monthly with a balanced liquid fertilizer during the growing season.',
    tip: 'If only the oldest lower leaves turn yellow, that is usually natural aging. Yellowing on fresh top growth points to watering or nutrient imbalance.',
  },
  'Pests (Spider Mites, Aphids, Mealybugs)': {
    title: 'Pest Infestation',
    urgency: 'High — Isolate Plant Immediately',
    cause: 'Warm, dry indoor air, low airflow, or hitchhiking insects from outdoor plants can trigger spider mites, aphids, or cottony mealybugs.',
    solution:
      'Move the affected plant away from nearby greenery. Wipe stems and leaf undersides with a damp cloth, then mist thoroughly with diluted cold-pressed neem oil (5 ml neem oil + 2 drops mild liquid soap in 1 litre of water) once a week for 3 weeks.',
    tip: 'Inspect the undersides of leaves and stem nodes every week—catching early webbing or sticky residue stops outbreaks fast.',
  },
  'Drooping or Wilting Leaves': {
    title: 'Drooping / Wilting Leaves',
    urgency: 'Urgent — Inspect Roots & Soil',
    cause: 'Triggered either by severe underwatering (dry, shrinking soil) or root suffocation from prolonged waterlogging.',
    solution:
      'Check 2 inches below the surface. If dry and pulling away from the pot edges, soak the pot in a tray of water for 20 minutes until hydrated. If the soil is soggy and smells sour, unpot immediately, trim mushy brown roots, and repot in fresh airy mix.',
    tip: 'Keep tropical houseplants away from AC vents, room heaters, and hot afternoon window drafts that cause sudden moisture shock.',
  },
  'Brown Crispy Tips or Spots': {
    title: 'Brown Tips / Sun Scorch',
    urgency: 'Low to Moderate — Adjust Placement',
    cause: 'Direct harsh afternoon sunlight burning delicate foliage, very dry air, or tap-water mineral buildup.',
    solution:
      'Shift the plant a few feet back from south/west windows behind sheer filtered light. Group humidity-loving plants together or place on a pebble tray. Trim dead brown edges cleanly along the natural leaf curve with sanitized scissors.',
    tip: 'Always water directly at the soil line rather than overhead—wet leaves in stagnant indoor air encourage fungal leaf spots.',
  },
  'Leggy or Stretched Stems': {
    title: 'Leggy / Weak Growth',
    urgency: 'Low — Improve Light Exposure',
    cause: 'Insufficient light causes stems to stretch thin and pale as the plant reaches toward the nearest window.',
    solution:
      'Relocate to a brighter spot with 4–6 hours of bright indirect light, rotate the pot 90 degrees every week for even growth, and pinch or prune overly long stems just above a leaf node to encourage fuller branching.',
    tip: 'Saved stem cuttings from healthy herbs and pothos can be rooted in clean water to propagate new plants!',
  },
};

const Guide = () => {
  const [symptom, setSymptom] = useState('');
  const [diagnosis, setDiagnosis] = useState(null);

  const handleSymptomChange = (value) => {
    setSymptom(value);
    if (value && DIAGNOSES[value]) {
      setDiagnosis(DIAGNOSES[value]);
    }
  };

  const handleDiagnose = () => {
    if (symptom && DIAGNOSES[symptom]) {
      setDiagnosis(DIAGNOSES[symptom]);
    } else {
      setDiagnosis(null);
    }
  };

  const guides = [
    {
      title: 'Smart Watering Habits',
      icon: Droplet,
      color: 'text-blue-500 bg-blue-500/10',
      desc: 'Skip rigid calendar watering. Press a finger 2 inches into the soil—water thoroughly until it drains out the bottom only when the top layer feels dry.',
    },
    {
      title: 'Light & Window Placement',
      icon: Sun,
      color: 'text-amber-500 bg-amber-500/10',
      desc: 'Bright indirect light (near an east window or behind a sheer curtain) suits most indoor tropicals. Flowering plants and herbs thrive with 4–6 hours of direct morning sun.',
    },
    {
      title: 'Airy Potting Mixes',
      icon: Leaf,
      color: 'text-emerald-500 bg-emerald-500/10',
      desc: 'Dense red garden clay suffocates container roots. Use an aerated blend of cocopeat, aged vermicompost, and perlite or pumice so roots receive both moisture and oxygen.',
    },
  ];

  const careLevels = [
    {
      level: 'Easy Care',
      badgeClass: 'bg-emerald-500 text-white',
      summary: 'Forgiving plants ideal for beginners and busy homes. Tolerate missed waterings and varied indoor light.',
    },
    {
      level: 'Medium Care',
      badgeClass: 'bg-amber-500 text-white',
      summary: 'Rewarding plants that thrive with consistent watering rhythms, bright filtered light, and occasional feeding.',
    },
    {
      level: 'Hard Care',
      badgeClass: 'bg-rose-500 text-white',
      summary: 'Collector favorites requiring steady humidity, tailored soil drainage, and attentive seasonal adjustments.',
    },
  ];

  const calendarEvents = [
    {
      season: 'Spring (Feb–Apr)',
      title: 'Active Growth & Repotting',
      desc: 'Fresh shoots emerge as days warm. Refresh topsoil, repot root-bound plants up one pot size, and start monthly organic feeding.',
    },
    {
      season: 'Summer (May–Jun)',
      title: 'Hydration & Sun Shielding',
      desc: 'Evaporation peaks in Indian summers. Check moisture daily, pull indoor plants back from harsh noon glare, and mulch balcony pots.',
    },
    {
      season: 'Monsoon (Jul–Sep)',
      title: 'Airflow & Drainage Watch',
      desc: 'High humidity slows drying. Empty catch-trays promptly to prevent root rot, increase spacing for airflow, and watch for fungal spots.',
    },
    {
      season: 'Winter (Nov–Jan)',
      title: 'Rest & Gentle Care',
      desc: 'Growth slows naturally. Cut watering intervals in half, pause fertilizer until spring, and wipe dust off leaves to maximize winter sunlight.',
    },
  ];

  return (
    <div className="bg-base-100 min-h-screen py-16 px-4 sm:px-6 lg:px-8 transition-colors duration-300 relative overflow-hidden">
      <div className="absolute top-1/4 left-1/4 w-96 h-96 rounded-full bg-primary/5 blur-[120px] pointer-events-none"></div>

      <div className="mx-auto max-w-6xl">
        {/* Header */}
        <header className="text-center max-w-3xl mx-auto mb-20 space-y-4">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 border border-primary/20 text-primary text-sm font-semibold">
            <HeartHandshake className="h-4 w-4" /> Plant Care Center
          </div>
          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-base-content font-heading leading-tight">
            Help Every Plant Thrive
          </h1>
          <p className="text-base-content/75 text-sm sm:text-base leading-relaxed">
            Practical watering habits, sunlight placement tips, an Indian seasonal care calendar, and an instant symptom troubleshooter—curated by our greenhouse horticulturists.
          </p>
        </header>

        {/* Core Care Guides */}
        <section className="mb-20">
          <div className="text-center max-w-xl mx-auto mb-12 space-y-2">
            <span className="text-primary font-bold text-sm tracking-wider uppercase">Plant Fundamentals</span>
            <h2 className="text-3xl font-bold text-base-content font-heading">Core Care Pillars</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {guides.map((g) => {
              const Icon = g.icon;
              return (
                <div
                  key={g.title}
                  className="p-6 rounded-[24px] border border-base-300/40 glass-card space-y-4 hover:border-primary/25 transition-all duration-300"
                >
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${g.color}`}>
                    <Icon className="h-6 w-6" />
                  </div>
                  <h3 className="text-xl font-bold text-base-content font-heading">{g.title}</h3>
                  <p className="text-base-content/75 text-sm leading-relaxed">{g.desc}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Care Difficulty Guide */}
        <section className="mb-20 p-6 sm:p-8 rounded-[28px] border border-base-300/40 bg-base-200/40 glass-card space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <span className="text-primary font-bold text-xs tracking-wider uppercase">Catalog Badges Explained</span>
              <h2 className="text-2xl font-bold text-base-content font-heading mt-1">Choosing the Right Care Level</h2>
            </div>
            <Link
              to="/category"
              className="btn btn-outline border-base-300 btn-sm rounded-xl text-xs font-semibold flex items-center gap-1.5 self-start sm:self-auto"
            >
              Browse by Care Level <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {careLevels.map((item) => (
              <div key={item.level} className="p-5 rounded-2xl bg-base-100/70 border border-base-300/40 space-y-3">
                <span className={`badge border-none font-bold text-xs px-3 py-2.5 ${item.badgeClass}`}>{item.level}</span>
                <p className="text-sm text-base-content/80 leading-relaxed">{item.summary}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Seasonal Gardening Calendar */}
        <section className="mb-20">
          <div className="text-center max-w-xl mx-auto mb-12 space-y-2">
            <span className="text-primary font-bold text-sm tracking-wider uppercase">Year-Round Rhythm</span>
            <h2 className="text-3xl font-bold text-base-content font-heading">Seasonal Care Calendar</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {calendarEvents.map((evt) => (
              <div
                key={evt.season}
                className="p-6 rounded-[24px] border border-base-300/40 glass-card flex flex-col justify-between gap-4 hover:border-primary/20 transition-all duration-300"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-primary font-bold text-xs uppercase tracking-wider">{evt.season}</span>
                    <Calendar className="h-4.5 w-4.5 text-accent" />
                  </div>
                  <h3 className="text-lg font-bold text-base-content font-heading">{evt.title}</h3>
                  <p className="text-base-content/75 text-sm leading-relaxed">{evt.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Interactive Diagnosis Tool */}
        <section className="max-w-4xl mx-auto">
          <div className="text-center max-w-xl mx-auto mb-12 space-y-2">
            <span className="text-primary font-bold text-sm tracking-wider uppercase">Plant Troubleshooter</span>
            <h2 className="text-3xl font-bold text-base-content font-heading">Quick Symptom Checker</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
            {/* Input Form Card */}
            <div className="md:col-span-5 p-6 rounded-[24px] border border-base-300/40 glass-card space-y-6">
              <div className="flex items-center gap-3">
                <div className="bg-error/10 p-2 rounded-xl text-error">
                  <Bug className="h-6 w-6" />
                </div>
                <h3 className="text-lg font-bold text-base-content font-heading">What Do You Notice?</h3>
              </div>
              <p className="text-base-content/75 text-sm leading-relaxed">
                Pick a symptom below to inspect likely causes and get step-by-step recovery advice.
              </p>

              <div className="form-control w-full space-y-4">
                <select
                  className="select select-bordered rounded-xl w-full text-sm h-11"
                  value={symptom}
                  onChange={(e) => handleSymptomChange(e.target.value)}
                >
                  <option value="" disabled>
                    Select a plant symptom
                  </option>
                  {Object.keys(DIAGNOSES).map((key) => (
                    <option key={key} value={key}>
                      {key}
                    </option>
                  ))}
                </select>
                <button
                  onClick={handleDiagnose}
                  disabled={!symptom}
                  className="btn btn-primary w-full h-11 rounded-xl btn-premium text-sm font-semibold shadow-md flex items-center justify-center gap-1.5"
                >
                  <Eye className="h-4.5 w-4.5" /> View Treatment Plan
                </button>
              </div>
            </div>

            {/* Results Panel */}
            <div className="md:col-span-7 h-full">
              {diagnosis ? (
                <div className="p-6 rounded-[24px] border border-primary/20 bg-primary/5 glass-card space-y-5 animate-fade-in-up">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-primary">
                      <Sparkles className="h-5 w-5 text-accent" />
                      <h3 className="text-xl font-bold font-heading">{diagnosis.title}</h3>
                    </div>
                    <span className="badge bg-primary/15 text-primary border-none font-bold text-xs px-3 py-2">
                      {diagnosis.urgency}
                    </span>
                  </div>

                  <div className="space-y-4 text-sm">
                    <div className="space-y-1">
                      <p className="font-bold text-base-content">Likely Cause:</p>
                      <p className="text-base-content/80 leading-relaxed">{diagnosis.cause}</p>
                    </div>

                    <div className="space-y-1">
                      <p className="font-bold text-base-content">Step-by-Step Fix:</p>
                      <p className="text-base-content/80 leading-relaxed">{diagnosis.solution}</p>
                    </div>

                    <div className="p-4 rounded-xl bg-accent/10 border border-accent/20">
                      <p className="font-bold text-primary font-heading mb-1">Grower Tip:</p>
                      <p className="text-base-content/85 leading-relaxed">{diagnosis.tip}</p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="p-12 rounded-[24px] border border-base-300/40 glass-card text-center flex flex-col items-center justify-center gap-4 h-full min-h-[260px]">
                  <Sprout className="h-10 w-10 text-primary/40" />
                  <p className="text-base-content/65 text-sm font-medium max-w-xs">
                    Select a symptom from the selector to load targeted plant recovery steps.
                  </p>
                </div>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};

export default Guide;
