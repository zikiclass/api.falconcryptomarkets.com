"use client";

import Script from "next/script";
import { MessageCircle } from "lucide-react";
import { CHAT_CONFIG } from "../app/config/chat";

export default function GlobalChat() {
  const { smartsupp, whatsapp } = CHAT_CONFIG;

  const whatsappUrl = `https://wa.me/${whatsapp.number}?text=${encodeURIComponent(
    whatsapp.message,
  )}`;

  return (
    <>
      {/* Smartsupp Live Chat */}
      {smartsupp.enabled && smartsupp.key && (
        <Script id="smartsupp-chat" strategy="afterInteractive">
          {`
            var _smartsupp = window._smartsupp || {};
            _smartsupp.key = '${smartsupp.key}';
            window._smartsupp = _smartsupp;

            (function(d) {
              var s, c, o = window.smartsupp = function() {
                o._.push(arguments);
              };
              o._ = [];

              s = d.getElementsByTagName('script')[0];
              c = d.createElement('script');
              c.type = 'text/javascript';
              c.charset = 'utf-8';
              c.async = true;
              c.src = 'https://www.smartsuppchat.com/loader.js?';

              s.parentNode.insertBefore(c, s);
            })(document);
          `}
        </Script>
      )}

      {/* WhatsApp Floating Button */}
      {whatsapp.enabled && whatsapp.number?.trim() && (
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Chat with us on WhatsApp"
          title="Chat with us on WhatsApp"
          className="global-whatsapp-button"
        >
          <MessageCircle size={29} strokeWidth={2.2} />
          <span className="whatsapp-online-dot" />
        </a>
      )}
    </>
  );
}
