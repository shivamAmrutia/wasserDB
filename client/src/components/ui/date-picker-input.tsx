import * as React from "react";
import { cn } from "@/lib/utils";
import { formatDate, parseDate, isValidDate } from "@/lib/date-utils";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";

interface DatePickerInputProps {
  value?: string;
  onChange?: (date: string) => void;
  onBlur?: () => void;
  error?: string;
  label?: string;
  required?: boolean;
  className?: string;
  disabled?: boolean;
}

const DatePickerInput = React.forwardRef<HTMLButtonElement, DatePickerInputProps>(
  ({ className, value, onChange, onBlur, error, label, required, disabled, ...props }, ref) => {
    const [inputValue, setInputValue] = React.useState(value || "");
    const [isOpen, setIsOpen] = React.useState(false);

    React.useEffect(() => {
      setInputValue(value || "");
    }, [value]);

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const newValue = e.target.value;
      setInputValue(newValue);
      
      if (isValidDate(newValue)) {
        onChange?.(newValue);
      }
    };

    const handleInputBlur = () => {
      if (!isValidDate(inputValue)) {
        setInputValue(value || "");
      }
      onBlur?.();
    };

    return (
      <div className="space-y-2">
        {label && (
          <label className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
            {label}
            {required && <span className="text-destructive ml-1">*</span>}
          </label>
        )}
        <div className="relative z-[9999]">
          <DatePicker
            selected={value ? parseDate(value) : undefined}
            onChange={(date: Date | null) => {
              if (date) {
                const formattedDate = formatDate(date);
                setInputValue(formattedDate);
                onChange?.(formattedDate);
              }
            }}
            onBlur={handleInputBlur}
            disabled={disabled}
            open={isOpen}
            onCalendarOpen={() => setIsOpen(true)}
            onCalendarClose={() => setIsOpen(false)}
            showYearDropdown
            scrollableYearDropdown
            yearDropdownItemNumber={50}
            customInput={
              <input
                type="text"
                value={inputValue}
                onChange={handleInputChange}
                onBlur={handleInputBlur}
                onClick={() => setIsOpen(true)}
                className={cn(
                  "w-full flex items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50",
                  error && "border-destructive",
                  className
                )}
                placeholder="MM-DD-YYYY"
                {...props}
              />
            }
            dateFormat="MM/dd/yyyy"
            portalId="datepicker-portal"
            popperPlacement="top"
          />
          <style>
            {`
              .react-datepicker__day--selected {
                background-color: black !important;
                color: white !important;
              }
              .react-datepicker__day--keyboard-selected {
                background-color: black !important;
                color: white !important;
              }
              .react-datepicker__day:hover {
                background-color: #e5e5e5 !important;
              }
              .react-datepicker__day--outside-month {
                color: #b0b0b0 !important;
                visibility: hidden;
              }
              .react-datepicker-popper {
                z-index: 99999 !important;
                pointer-events: auto !important;
              }
              .react-datepicker {
                z-index: 99999 !important;
                pointer-events: auto !important;
              }
            `}
          </style>
        </div>
        {error && <p className="text-sm text-destructive">{error}</p>}
      </div>
    );
  }
);

DatePickerInput.displayName = "DatePickerInput";

export { DatePickerInput }; 