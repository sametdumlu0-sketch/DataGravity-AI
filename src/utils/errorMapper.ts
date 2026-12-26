export interface FormattedError {
  title: string;
  message: string;
  isRateLimit: boolean;
  canRetry: boolean;
}

export function formatErrorMessage(err: any): FormattedError {
  const msg = typeof err === 'string' ? err : err?.message || JSON.stringify(err || '');
  const lower = msg.toLowerCase();

  if (
    lower.includes('429') ||
    lower.includes('resource_exhausted') ||
    lower.includes('quota') ||
    lower.includes('rate_limit') ||
    lower.includes('rate limit') ||
    lower.includes('overloaded') ||
    lower.includes('istek sınırı')
  ) {
    return {
      title: 'Yapay Zeka Yoğunluğu (Rate Limit)',
      message:
        'Seçili AI sağlayıcısı şu an yoğun veya kota sınırına ulaştı. Birkaç saniye sonra tekrar deneyebilir ya da Ayarlar bölümünden diğer motora geçebilirsiniz.',
      isRateLimit: true,
      canRetry: true,
    };
  }

  if (
    lower.includes('401') ||
    lower.includes('403') ||
    lower.includes('api_key') ||
    lower.includes('authentication') ||
    lower.includes('tanımlı değil') ||
    lower.includes('credit balance')
  ) {
    return {
      title: 'API Anahtarı / Yetki Kontrolü',
      message:
        'Seçili sağlayıcı için geçerli bir API anahtarı bulunamadı veya bakiye yetersiz. Sağ üstteki Ayarlar penceresinden Gemini 4 / Claude 5 anahtarınızı girin veya Python ML motoruna geçin.',
      isRateLimit: false,
      canRetry: false,
    };
  }

  if (lower.includes('500') || lower.includes('internal server') || lower.includes('sunucu')) {
    return {
      title: 'Geçici Sunucu Aksaması',
      message: 'Sunucuyla iletişim kurulurken geçici bir aksama yaşandı. Lütfen tekrar deneyin.',
      isRateLimit: false,
      canRetry: true,
    };
  }

  if (lower.includes('failed to fetch') || lower.includes('networkerror') || lower.includes('bağlantı')) {
    return {
      title: 'Bağlantı Kontrolü',
      message: 'Sunucuya veya ağa erişilemiyor. Bağlantınızı kontrol edip tekrar deneyin.',
      isRateLimit: false,
      canRetry: true,
    };
  }

  return {
    title: 'Analiz Uyarısı',
    message: msg.replace(/[*#`]/g, '').trim() || 'İşlem sırasında beklenmeyen bir aksama oluştu.',
    isRateLimit: false,
    canRetry: true,
  };
}
