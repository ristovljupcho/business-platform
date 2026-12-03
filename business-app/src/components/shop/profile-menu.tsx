"use client";

import { LogIn, LogOut, Monitor, Moon, Sun, UserRound } from "lucide-react";
import Link from "next/link";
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
import { clerkEnabled } from "@/lib/auth/config";
import { useShopSession } from "@/lib/auth/session";

export function ProfileMenu() {
  const { t } = useI18n();
  const { theme, setTheme } = useTheme();
  const { ready, signedIn, signOut } = useShopSession();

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
        {clerkEnabled && ready && (
          <>
            <DropdownMenuItem asChild>
              <Link href={signedIn ? "/account" : "/sign-in"}>
                {signedIn ? (
                  <UserRound aria-hidden="true" />
                ) : (
                  <LogIn aria-hidden="true" />
                )}
                {t(signedIn ? "View profile" : "Login")}
              </Link>
            </DropdownMenuItem>
            {signedIn && (
              <DropdownMenuItem
                onSelect={() => {
                  void signOut?.().catch(() =>
                    toast.error(t("Unable to sign out.")),
                  );
                }}
              >
                <LogOut aria-hidden="true" />
                {t("Sign out")}
              </DropdownMenuItem>
            )}
            <DropdownMenuSeparator />
          </>
        )}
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
