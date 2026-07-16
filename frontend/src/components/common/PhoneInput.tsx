import { forwardRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { Input } from './Input';

interface PhoneInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  value: string;
  onChange: (value: string) => void;
  error?: string;
}

export const PhoneInput = forwardRef<HTMLInputElement, PhoneInputProps>(
  ({ value, onChange, error, className, ...props }, ref) => {
    const [countryCode, setCountryCode] = useState('+1');

    const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const raw = e.target.value.replace(/\D/g, '');
      onChange(`${countryCode}${raw}`);
    };

    const displayValue = value.replace(countryCode, '');

    return (
      <div className="space-y-2">
        <div className="flex gap-2">
          <select
            value={countryCode}
            onChange={(e) => setCountryCode(e.target.value)}
            className="h-10 rounded-lg border border-input bg-background/50 px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <option value="+1">🇺🇸 +1</option>
            <option value="+44">🇬🇧 +44</option>
            <option value="+91">🇮🇳 +91</option>
            <option value="+86">🇨🇳 +86</option>
            <option value="+81">🇯🇵 +81</option>
            <option value="+49">🇩🇪 +49</option>
            <option value="+33">🇫🇷 +33</option>
            <option value="+39">🇮🇹 +39</option>
            <option value="+55">🇧🇷 +55</option>
            <option value="+61">🇦🇺 +61</option>
          </select>
          <Input
            ref={ref}
            type="tel"
            value={displayValue}
            onChange={handlePhoneChange}
            error={error}
            className={cn(className)}
            placeholder="Phone number"
            {...props}
          />
        </div>
      </div>
    );
  }
);

PhoneInput.displayName = 'PhoneInput';