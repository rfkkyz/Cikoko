import React, { useState, useEffect, useRef } from 'react';
import {
  ShoppingBag,
  CalendarCheck,
  Coffee,
  Home,
  Wrench,
  CheckCircle2,
  ArrowRight,
  MessageCircle,
  Sparkles,
} from 'lucide-react';
import { fetchServices } from '../services/api';
import { useSettings } from '../context/SettingsContext';
import { DEFAULT_SERVICES_CONTENT, readWebsiteContent } from '../data/websiteContent';

export default function ServicesSection() {
  const { settings } = useSettings();
  const [services, setServices] = useState([]);
  const [activeService, setActiveService] = useState(0);
  const detailPanelRef = useRef(null);
  const sectionContent = readWebsiteContent(settings, 'services_content', DEFAULT_SERVICES_CONTENT);

  useEffect(() => {
    let active = true;
    fetchServices().then((data) => {
      if (active) setServices(data);
    });
    return () => {
      active = false;
    };
  }, []);

  const getIcon = (iconName, isActive) => {
    const cls = `w-5 h-5 ${isActive ? 'text-neutral-950' : 'text-neutral-700'}`;
    switch (iconName) {
      case 'ShoppingBag':
        return <ShoppingBag className={cls} strokeWidth={1.8} />;
      case 'CalendarCheck':
        return <CalendarCheck className={cls} strokeWidth={1.8} />;
      case 'Coffee':
        return <Coffee className={cls} strokeWidth={1.8} />;
      case 'Home':
        return <Home className={cls} strokeWidth={1.8} />;
      case 'Wrench':
        return <Wrench className={cls} strokeWidth={1.8} />;
      default:
        return <Sparkles className={cls} strokeWidth={1.8} />;
    }
  };

  const currentService = services[activeService] || services[0];

  const selectService = (index) => {
    setActiveService(index);
    if (window.matchMedia('(max-width: 1023px)').matches) {
      requestAnimationFrame(() => {
        detailPanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }
  };

  return (
    <section id="layanan" className="py-12 sm:py-16 bg-neutral-50/70 border-t border-neutral-100 scroll-mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <span className="text-[11px] font-extrabold tracking-wider uppercase text-amber-600">
              {sectionContent.eyebrow}
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-neutral-950 tracking-tight mt-1">
              {sectionContent.title}
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-neutral-500 max-w-md">
            {sectionContent.description}
          </p>
        </div>

        {/* Services Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">

          {/* Left Selector List */}
          <div className="lg:col-span-5 space-y-2.5">
            {services.map((service, index) => {
              const isSelected = activeService === index;
              return (
                <button
                  key={service.id || index}
                  onClick={() => selectService(index)}
                  className={`w-full text-left p-4 rounded-xl transition-all border flex items-center gap-3.5 cursor-pointer ${isSelected
                      ? 'bg-amber-50 border-amber-400 shadow-xs'
                      : 'bg-white/70 hover:bg-white border-neutral-200/80'
                    }`}
                >
                  <div
                    className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 transition-colors ${isSelected ? 'bg-amber-400' : 'bg-neutral-100'
                      }`}
                  >
                    {getIcon(service.icon, isSelected)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className={`text-sm font-bold leading-snug ${isSelected ? 'text-neutral-950' : 'text-neutral-800'}`}>
                      {service.title}
                    </h3>
                    <p className="text-xs text-neutral-500 line-clamp-1 mt-0.5">
                      {service.summary}
                    </p>
                  </div>
                  <ArrowRight
                    className={`w-4 h-4 shrink-0 transition-transform ${isSelected ? 'text-neutral-950 translate-x-0.5' : 'text-neutral-300'
                      }`}
                  />
                </button>
              );
            })}
          </div>

          {/* Right Detail Panel */}
          {currentService && (
            <div
              ref={detailPanelRef}
              className="lg:col-span-7 scroll-mt-24 bg-white rounded-2xl p-6 sm:p-8 border border-neutral-200/80 space-y-6"
            >
              <div className="flex items-start justify-between gap-4 border-b border-neutral-100 pb-5">
                <div>
                  <span className="text-[10px] font-bold tracking-wider uppercase text-amber-600 bg-amber-50 px-2.5 py-1 rounded-md">
                    Detail Layanan
                  </span>
                  <h3 className="text-xl sm:text-2xl font-extrabold text-neutral-950 mt-2">
                    {currentService.title}
                  </h3>
                </div>
              </div>

              <p className="text-xs sm:text-sm text-neutral-600 leading-relaxed">
                {currentService.description}
              </p>

              {currentService.target_market && (
                <div className="bg-neutral-50 p-3.5 rounded-xl border border-neutral-200/60">
                  <span className="text-[10px] font-bold text-neutral-500 uppercase tracking-wider block mb-1">
                    Cocok Untuk
                  </span>
                  <p className="text-xs sm:text-sm font-semibold text-neutral-900">
                    {currentService.target_market}
                  </p>
                </div>
              )}

              <div className="space-y-2.5">
                <h4 className="text-[11px] font-bold uppercase tracking-wider text-neutral-900">
                  Keunggulan Layanan
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {(Array.isArray(currentService.benefits) ? currentService.benefits : []).map((b, i) => (
                    <div key={i} className="flex items-start gap-2 bg-neutral-50 p-3 rounded-xl border border-neutral-100">
                      <CheckCircle2 className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                      <span className="text-xs text-neutral-800 font-medium">{b}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-4 border-t border-neutral-100 flex flex-col sm:flex-row items-center justify-between gap-4">
                <span className="text-xs text-neutral-500">
                  {sectionContent.contact_prompt}
                </span>
                <a
                  href={`https://wa.me/${String(sectionContent.whatsapp_number || settings.whatsapp || '6287748458080').replace(/[^\d]/g, '')}?text=${encodeURIComponent(`Halo Admin Cikoko Collection, saya ingin konsultasi mengenai layanan: ${currentService.title}`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-amber-400 hover:bg-amber-500 text-neutral-950 font-bold px-5 py-2.5 rounded-lg text-xs transition-colors"
                >
                  <MessageCircle className="w-4 h-4 text-neutral-950" />
                  <span>{sectionContent.button_text}</span>
                </a>
              </div>
            </div>
          )}

        </div>
      </div>
    </section>
  );
}
