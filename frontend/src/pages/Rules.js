import React from 'react';
import './Rules.css';

export default function Rules() {
  return (
    <div className="rules-container">
      <div className="card rules-card">
        <h1>📋 Kurallar ve Şartlar</h1>
        
        <section>
          <h2>1. Yaş Sınırı</h2>
          <p>Bu platform sadece 18 yaş ve üzeri kişilere açıktır.</p>
        </section>

        <section>
          <h2>2. +18 İçerik Yasağı</h2>
          <p>
            Platform içerisinde açık, argo veya cinsel içerik kesinlikle yasaktır.
            İhlal durumunda hesabınız kalıcı olarak silinecektir.
          </p>
        </section>

        <section>
          <h2>3. Saygılı İletişim</h2>
          <p>
            Tüm kullanıcılara saygılı davranmalısınız. Taciz, tehdit veya ayrımcı
            davranışlar kesinlikle yasaktır.
          </p>
        </section>

        <section>
          <h2>4. Kişisel Bilgiler</h2>
          <p>
            Kişisel telefon numarası, adres veya banka bilgisi paylaşmayın.
            Platform içerisinde iletişim kurmaya çalışın.
          </p>
        </section>

        <section>
          <h2>5. Sahte Profil</h2>
          <p>
            Yalancı bilgi veya başkasının fotoğrafı kullanan hesaplar kapatılacaktır.
          </p>
        </section>

        <section>
          <h2>6. Ticari Amaç</h2>
          <p>
            Platform üzerinden ticari faaliyet yürütmek yasaktır.
          </p>
        </section>

        <section>
          <h2>7. Gizlilik</h2>
          <p>
            Başkasının profil bilgilerini onayı olmadan yayınlamayın.
          </p>
        </section>

        <section>
          <h2>8. Yaptırım</h2>
          <p>
            Kuralları ihlal eden hesaplar uyarılabilir, kısıtlanabilir veya kalıcı
            olarak kapatılabilir.
          </p>
        </section>

        <p className="accept-notice">
          Kayıt yaparak bu kuralları kabul etmiş sayılırsınız.
        </p>
      </div>
    </div>
  );
}
