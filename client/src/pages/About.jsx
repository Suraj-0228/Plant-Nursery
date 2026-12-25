import React from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Clock, Award, ShieldCheck, HeartHandshake, ArrowRight, Sprout } from 'lucide-react';

const About = () => {
  const team = [
    {
      name: 'Aarav Kulkarni',
      role: 'Founder & Head Horticulturist',
      bio: '12+ years cultivating native Indian herbs, flowering perennials, and resilient indoor foliage.',
      img: 'https://i.pinimg.com/736x/00/3e/de/003ede0c10fd58e0e285f21ab84963e4.jpg',
    },
    {
      name: 'Meera Nair',
      role: 'Indoor Plant & Light Specialist',
      bio: 'Curates apartment-friendly air-purifying collections and authors our plant-specific care guides.',
      img: 'https://i.pinimg.com/736x/db/f8/24/dbf8248fc1d263f15184c2c5510d3256.jpg',
    },
    {
      name: 'Riya Deshmukh',
      role: 'Packaging & Customer Care Lead',
      bio: 'Oversees breathable courier packaging and supports customers under our 30-Day Green Guarantee.',
      img: 'https://i.pinimg.com/736x/c6/99/c2/c699c22b7721bc635bc36c30816e740f.jpg',
    },
  ];

  return (
    <div className="bg-base-100 min-h-screen transition-colors duration-300">
      {/* Hero Section */}
      <div
        className="hero min-h-[450px] relative overflow-hidden"
        style={{ backgroundImage: 'url(https://i.pinimg.com/1200x/0c/ad/12/0cad129d9c0d34eaac50302009a2360c.jpg)' }}
      >
        <div className="hero-overlay bg-black/65"></div>
        <div className="hero-content text-center text-neutral-content relative z-10">
          <div className="max-w-2xl space-y-6">
            <span className="text-accent font-bold text-sm tracking-widest uppercase">Our Heritage</span>
            <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight font-heading text-white">
              The GreenThumb Story
            </h1>
            <p className="text-white/90 text-sm sm:text-base leading-relaxed">
              Started as a family-run shade-house in Bengaluru, GreenThumb Nursery has grown into a dedicated botanical boutique bringing healthy, organically nurtured indoor plants, outdoor trees, culinary herbs, and flowering varieties to homes across India.
            </p>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 space-y-24">
        {/* Our Mission Section */}
        <section className="text-center max-w-3xl mx-auto space-y-5">
          <span className="text-primary font-bold text-sm tracking-wider uppercase font-heading">Core Philosophy</span>
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-base-content font-heading">
            Cultivating Living Spaces That Breathe
          </h2>
          <p className="text-base-content/80 text-sm sm:text-base leading-relaxed">
            We believe buying a plant online should feel just as reassuring as choosing one in person at a local greenhouse. Every listing comes with honest care difficulty labels, species-specific light and watering instructions, and breathable eco-packaging built for safe doorstep delivery.
          </p>
        </section>

        {/* Nursery Standards Strip */}
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            { value: '100% Organic', label: 'Cocopeat & compost soil blends' },
            { value: '30-Day', label: 'Live Arrival Green Guarantee' },
            { value: '4 Curated', label: 'Indoor, Outdoor, Herbs & Flowers' },
            { value: 'Pan-India', label: 'Ventilated courier dispatch' },
          ].map((stat) => (
            <div
              key={stat.value}
              className="p-6 rounded-3xl border border-base-300/40 bg-base-200/40 text-center space-y-1.5 glass-card"
            >
              <p className="text-2xl sm:text-3xl font-extrabold text-primary font-heading">{stat.value}</p>
              <p className="text-xs sm:text-sm text-base-content/75">{stat.label}</p>
            </div>
          ))}
        </section>

        {/* Quality Pillars */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="p-8 rounded-3xl border border-base-300/40 bg-base-200/50 flex flex-col gap-4 text-center items-center hover:border-primary/20 transition-all duration-300">
            <div className="bg-primary/10 p-3.5 rounded-2xl text-primary">
              <Award className="h-6 w-6" />
            </div>
            <h3 className="text-lg font-bold text-base-content font-heading">Healthy Root Systems</h3>
            <p className="text-base-content/75 text-sm leading-relaxed">
              We acclimatize every plant in our Bengaluru greenhouse before shipping so roots arrive established and ready to settle into your home.
            </p>
          </div>

          <div className="p-8 rounded-3xl border border-base-300/40 bg-base-200/50 flex flex-col gap-4 text-center items-center hover:border-primary/20 transition-all duration-300">
            <div className="bg-primary/10 p-3.5 rounded-2xl text-primary">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <h3 className="text-lg font-bold text-base-content font-heading">Biodegradable Growers</h3>
            <p className="text-base-content/75 text-sm leading-relaxed">
              Grown in nutrient-rich organic potting mixes inside breathable nursery pots—free from harsh chemical growth-forcers.
            </p>
          </div>

          <div className="p-8 rounded-3xl border border-base-300/40 bg-base-200/50 flex flex-col gap-4 text-center items-center hover:border-primary/20 transition-all duration-300">
            <div className="bg-primary/10 p-3.5 rounded-2xl text-primary">
              <HeartHandshake className="h-6 w-6" />
            </div>
            <h3 className="text-lg font-bold text-base-content font-heading">Guided After-Care</h3>
            <p className="text-base-content/75 text-sm leading-relaxed">
              From detailed plant care tabs to our seasonal calendar and symptom checker, we help your plants thrive long after delivery.
            </p>
          </div>
        </section>

        {/* Meet the Team Section */}
        <section className="space-y-14">
          <div className="text-center max-w-xl mx-auto space-y-2">
            <span className="text-primary font-bold text-sm tracking-wider uppercase font-heading">Greenhouse Team</span>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-base-content font-heading">
              Meet Our Plant Experts
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
            {team.map((member) => (
              <div key={member.name} className="premium-card p-6 flex flex-col items-center text-center gap-4 shadow-md">
                <div className="w-32 h-32 rounded-full overflow-hidden border-2 border-accent shadow-md">
                  <img src={member.img} alt={member.name} className="w-full h-full object-cover" />
                </div>
                <div className="space-y-1.5">
                  <h3 className="text-xl font-bold text-base-content font-heading">{member.name}</h3>
                  <p className="text-primary text-xs font-bold uppercase tracking-wider">{member.role}</p>
                  <p className="text-sm text-base-content/75 leading-relaxed pt-1">{member.bio}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Location and Hours Section */}
        <section className="p-8 sm:p-12 rounded-[32px] border border-base-300/40 bg-base-200/50 space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
            <div className="space-y-6">
              <h2 className="text-3xl font-bold text-base-content font-heading">Visit Our Bengaluru Greenhouse</h2>

              <div className="space-y-4 text-base-content/85 text-sm">
                <div className="flex items-start gap-3">
                  <MapPin className="text-primary mt-0.5 shrink-0" size={20} />
                  <span>123, ABC Street, Green City, State, 123456, India</span>
                </div>
                <div className="flex items-start gap-3">
                  <Clock className="text-primary mt-0.5 shrink-0" size={20} />
                  <div>
                    <p className="font-bold text-base-content font-heading mb-1">Hours of Operation</p>
                    <p>
                      <b>Monday – Friday:</b> 9:00 AM – 6:00 PM IST
                    </p>
                    <p>
                      <b>Saturday – Sunday:</b> 10:00 AM – 4:00 PM IST
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-3 pt-2">
                <Link to="/category" className="btn btn-primary btn-sm h-10 px-5 rounded-xl btn-premium font-semibold flex items-center gap-1.5">
                  <Sprout className="h-4 w-4" /> Explore Catalog
                </Link>
                <Link to="/contact" className="btn btn-outline border-base-300 btn-sm h-10 px-5 rounded-xl font-semibold flex items-center gap-1.5">
                  Contact Us <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>

            <div className="h-64 sm:h-80 w-full overflow-hidden rounded-2xl border border-base-300/40 shadow-inner">
              <iframe
                src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3887.985418781517!2d77.638699!3d12.972819!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3bae16a418770391%3A0xb50f46b826501036!2sIndiranagar%2C%20Bengaluru%2C%20Karnataka!5e0!3m2!1sen!2sin!4v1700000000000!5m2!1sen!2sin"
                width="100%"
                height="100%"
                style={{ border: 0 }}
                allowFullScreen=""
                loading="lazy"
                title="Greenhouse location map"
              ></iframe>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};

export default About;
