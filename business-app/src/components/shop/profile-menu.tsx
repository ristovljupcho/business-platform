"use client";

import { LogIn, LogOut, Monitor, Moon, Sun, UserRound } from "lucide-react";
import { useTheme } from "next-themes";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useI18n } from "@/lib/i18n/provider";

export function ProfileMenu({
  signedIn = false,
  onLogin,
  onViewProfile,
  onSignOut,
}: {
  signedIn?: boolean;
  onLogin?: () => void;
  onViewProfile?: () => void;
  onSignOut?: () => void;
}) {
  const { t } = useI18n();
  const { theme, setTheme } = useTheme();
  const comingSoon = () =>
    toast.info(t("Account features will be available soon."));

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          size="icon"
          variant="ghost"
          aria-label={t("Account menu")}
          title={t("Account menu")}
        >
          <UserRound aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-44">
        {signedIn ? (
          <>
            <DropdownMenuItem onSelect={onViewProfile ?? comingSoon}>
              <UserRound aria-hidden="true" />
              {t("View profile")}
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={onSignOut ?? comingSoon}>
              <LogOut aria-hidden="true" />
              {t("Sign out")}
            </DropdownMenuItem>
          </>
        ) : (
          <DropdownMenuItem onSelect={onLogin ?? comingSoon}>
            <LogIn aria-hidden="true" />
            {t("Login")}
          </DropdownMenuItem>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuLabel>{t("Appearance")}</DropdownMenuLabel>
        <DropdownMenuRadioGroup
          value={theme ?? "system"}
          onValueChange={setTheme}
          aria-label={t("Appearance")}
        >
          {[
            { value: "light", label: "Light", icon: Sun },
            { value: "dark", label: "Dark", icon: Moon },
            { value: "system", label: "System", icon: Monitor },
          ].map(({ value, label, icon: Icon }) => (
            <DropdownMenuRadioItem
              key={value}
              value={value}
              onSelect={(event) => event.preventDefault()}
            >
              <Icon aria-hidden="true" />
              {t(label)}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
