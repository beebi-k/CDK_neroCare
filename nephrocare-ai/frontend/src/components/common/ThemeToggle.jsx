import * as Menu from "@radix-ui/react-dropdown-menu";
import { Check, Monitor, Moon, Sun } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import useTheme from "../../hooks/useTheme";
import { cn } from "../../utils/cn";

const OPTIONS = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Monitor },
];

/** Light / dark / system switcher (shadcn "mode toggle" pattern on Radix DropdownMenu). */
export default function ThemeToggle({ className = "" }) {
  const { theme, resolvedTheme, setTheme } = useTheme();
  const Icon = resolvedTheme === "dark" ? Moon : Sun;
  return (
    <Menu.Root>
      <Menu.Trigger
        aria-label="Change colour theme"
        title="Change theme"
        className={cn(
          "relative grid h-9 w-9 place-items-center overflow-hidden rounded-lg border border-slate-200 bg-surface text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900",
          className
        )}
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={resolvedTheme}
            initial={{ rotate: -60, opacity: 0 }}
            animate={{ rotate: 0, opacity: 1 }}
            exit={{ rotate: 60, opacity: 0 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            className="grid place-items-center"
          >
            <Icon size={18} aria-hidden />
          </motion.span>
        </AnimatePresence>
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Content
          align="end"
          sideOffset={8}
          className="z-[70] min-w-[9.5rem] rounded-lg border border-slate-200 bg-surface p-1 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95"
        >
          {OPTIONS.map(({ value, label, icon: ItemIcon }) => (
            <Menu.Item
              key={value}
              onSelect={() => setTheme(value)}
              className="flex cursor-pointer select-none items-center gap-2 rounded-lg px-2.5 py-2 text-sm text-slate-700 outline-none transition data-[highlighted]:bg-slate-100 data-[highlighted]:text-slate-900"
            >
              <ItemIcon size={16} aria-hidden /> {label}
              {theme === value && <Check size={14} className="ml-auto text-slate-600" aria-hidden />}
            </Menu.Item>
          ))}
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>
  );
}
