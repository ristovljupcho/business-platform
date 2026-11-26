"use client";

import { LoadingScreen } from "@/components/shop/loading-screen";
import { useI18n } from "@/lib/i18n/provider";

export default function Loading() {
  const { t } = useI18n();
  return <LoadingScreen label={t("Loading shop")} />;
}
