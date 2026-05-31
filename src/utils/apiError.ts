const VALIDATION_MESSAGE_MAP: Record<string, string> = {
  "personalDataConsent must be equal to true":
    "Необходимо дать согласие на обработку персональных данных",
  "personalDataConsentVersion must be a string":
    "Не передана версия согласия на обработку персональных данных",
  "privacyPolicyVersion must be a string":
    "Не передана версия политики обработки персональных данных",
  "email must be an email": "Введите корректный email",
  "password must be a string": "Введите пароль",
  "password must be longer than or equal to 6 characters":
    "Пароль должен содержать минимум 6 символов",
};

function normalizeMessage(message: unknown): string[] {
  if (Array.isArray(message)) {
    return message.flatMap(normalizeMessage);
  }

  if (typeof message === "string") {
    return [VALIDATION_MESSAGE_MAP[message] || message];
  }

  return [];
}

export function getApiErrorMessage(error: unknown, fallback: string): string {
  const responseMessage = (
    error as { response?: { data?: { message?: unknown } } }
  )?.response?.data?.message;
  const messages = normalizeMessage(responseMessage);

  return messages.length > 0
    ? Array.from(new Set(messages)).join(". ")
    : fallback;
}
