'use client';
import { useState, useRef } from 'react';
import { X, Check, ChevronDown } from 'lucide-react';
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { toast } from "react-toastify";
import { CalendarIcon } from "lucide-react";

export default function AddExpenseModal({ open, onClose, onSuccess, userId }) {
  const [merchant, setMerchant] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState('');
  const [category, setCategory] = useState('');
  const [AiDetected, setAiDetected] = useState(false);
  const [overrode, setOverrode] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [categoryOpen, setCategoryOpen] = useState(false);
  const mobileCategories = ["Groceries", "Food", "Transport", "Shopping", "Utilities", "Rent", "Entertainment", "Health", "Travel", "Other"];

  async function fetchAPI(merchant) {
    try {
      const res = await fetch('/api/category-guesser', {
        method: "POST",
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ "text": merchant })
      });
      const data = await res.json();
      if (data.category) {
        setCategory(data.category);
        setAiDetected(true);
      }
    } catch (error) {
      console.error("Error fetching category:", error);
    }
  }

  const debounceTimer = useRef(null);

  const handleMerchantChange = (e) => {
    const value = e.target.value;
    setMerchant(value);
    setAiDetected(false);

    if (AiDetected || overrode) {
      setCategory("");
      setAiDetected(false);
      setOverrode(false);
    }
    if (overrode) return;
    
    clearTimeout(debounceTimer.current);
    if (value.length >= 3) {
      debounceTimer.current = setTimeout(() => {
        fetchAPI(value);
      }, 200);
    }
  };

  function handleCategoryChange(e) {
    setCategory(e.target.value);
    setOverrode(true);
    setAiDetected(false);
  }

  async function handleAddExpense() {
    if (!merchant.trim()) {
      toast.error("Please enter a description");
      return;
    }
    if (!amount || isNaN(amount) || parseFloat(amount) <= 0) {
      toast.error("Please enter a valid amount");
      return;
    }
    if (!date) {
      toast.error("Please select a date");
      return;
    }
    if (!category) {
      toast.error("Please select a category");
      return;
    }
    if (!userId) {
      toast.error("You must be logged in to add expenses");
      return;
    }

    const payload = {
      merchant: merchant.trim(),
      amount: parseFloat(amount),
      date,
      category,
      userId: userId,
    };

    setIsSubmitting(true);

    try {
      const res = await fetch("/api/add-expense", {
        method: "POST",
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include', // Important for cookie-based auth
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.message || 'Failed to add expense');
      }

      toast.success("Expense added successfully!");
      
      // Reset form
      setMerchant('');
      setAmount('');
      setDate('');
      setCategory('');
      setAiDetected(false);
      setOverrode(false);
      
      // Call success callback to refresh data
      if (onSuccess) {
        onSuccess();
      } else {
        onClose();
      }
    } catch (error) {
      console.error("Error adding expense:", error);
      toast.error(error.message || "Failed to add expense");
    } finally {
      setIsSubmitting(false);
    }
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[55] flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
      />

      <div className="relative w-full max-w-md bg-gradient-to-b from-slate-950 to-slate-900 rounded-2xl shadow-2xl border border-slate-800 p-6">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-slate-200 transition-colors"
          disabled={isSubmitting}
        >
          <X className="w-7 h-7 cursor-pointer" />
        </button>

        <h2 className="text-2xl font-bold text-white mb-6">Add Expense</h2>

        <div className="space-y-4">
          <div>
            <label className="block text-slate-300 text-sm mb-2">
              Description
            </label>
            <input
              type="text"
              value={merchant}
              onChange={handleMerchantChange}
              placeholder="e.g., Pizza, Uber Ride, Movie"
              className="w-full bg-slate-800 text-white text-sm px-4 py-3 rounded-lg border border-slate-700 focus:outline-none focus:border-slate-600 transition-colors"
              disabled={isSubmitting}
            />
          </div>

          {/* Amount */}
          <div>
            <label className="block text-slate-300 text-sm mb-2">
              Amount
            </label>
            <input
              type="String"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="0.00"
              className="w-full bg-slate-800 text-white text-sm px-4 py-3 rounded-lg border border-slate-700 focus:outline-none focus:border-slate-600 transition-colors"
              disabled={isSubmitting}
            />
          </div>

          {/* Date */}
          <div>
            <label className="block text-slate-300 text-sm mb-2">
              Date
            </label>
            <Popover>
              <PopoverTrigger asChild>
                <button 
                  className="w-full cursor-pointer bg-slate-800 text-white text-sm px-4 py-3 rounded-lg border border-slate-700 hover:border-slate-600 transition-colors flex items-center justify-between text-left"
                  disabled={isSubmitting}
                >
                  <span className={!date ? "text-slate-400" : ""}>
                    {date ? new Date(date + 'T00:00:00').toLocaleDateString() : "Select date"}
                  </span>
                  <CalendarIcon className="w-4 cursor-pointer h-4 text-slate-400" />
                </button>
              </PopoverTrigger>
              <PopoverContent className="w-auto z-[999] cursor-pointer p-0 text-gray-200 bg-slate-900 border-slate-700">
                <Calendar
                  mode="single"
                  className="cursor-pointer"
                  selected={date ? new Date(date + 'T00:00:00') : undefined}
                  onSelect={(selectedDate) => {
                    if (selectedDate) {
                      const year = selectedDate.getFullYear();
                      const month = String(selectedDate.getMonth() + 1).padStart(2, '0');
                      const day = String(selectedDate.getDate()).padStart(2, '0');
                      setDate(`${year}-${month}-${day}`);
                    }
                  }}
                  initialFocus
                />
              </PopoverContent>
            </Popover>
          </div>

          {/* Category */}
          <div>
            <label className="block cursor-pointer text-slate-300 text-sm mb-2">
              Category
            </label>
            <select
              value={category}
              onChange={handleCategoryChange}
              className="hidden sm:block w-full cursor-pointer bg-slate-900 text-white text-sm px-4 py-3 rounded-lg border border-slate-700 focus:outline-none focus:border-slate-600 transition-colors"
              disabled={isSubmitting}
            >
              <option value="" disabled>
                {AiDetected ? "Detected by AI" : "Select a category"}
              </option>
              <option value="Groceries">Groceries</option>
              <option value="Food">Food</option>
              <option value="Transport">Transport</option>
              <option value="Shopping">Shopping</option>
              <option value="Utilities">Utilities</option>
              <option value="Rent">Rent</option>
              <option value="Entertainment">Entertainment</option>
              <option value="Health">Health</option>
              <option value="Travel">Travel</option>
              <option value="Other">Other</option>
            </select>
            <div className="sm:hidden">
              <Popover open={categoryOpen} onOpenChange={setCategoryOpen}>
                <PopoverTrigger asChild>
                  <button
                    type="button"
                    className="w-full bg-slate-800 text-white text-sm px-4 py-3 rounded-lg border border-slate-700 hover:border-slate-600 transition-colors flex items-center justify-between text-left"
                    disabled={isSubmitting}
                  >
                    <span className={!category ? "text-slate-400" : ""}>
                      {category || (AiDetected ? "Detected by AI" : "Select a category")}
                    </span>
                    <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform duration-200 ${categoryOpen ? "rotate-180" : ""}`} />
                  </button>
                </PopoverTrigger>
                <PopoverContent className="z-[999] w-[var(--radix-popover-trigger-width)] p-1 bg-slate-900 border-slate-700 rounded-lg">
                  <div className="max-h-56 overflow-y-auto">
                    {mobileCategories.map((item) => (
                      <button
                        key={item}
                        type="button"
                        onClick={() => {
                          handleCategoryChange({ target: { value: item } });
                          setCategoryOpen(false);
                        }}
                        className={`w-full flex items-center justify-between px-3 py-2.5 rounded-md text-sm text-left transition-colors ${category === item ? "bg-teal-600/20 text-teal-300" : "text-slate-200 active:bg-slate-800"}`}
                      >
                        {item}
                        {category === item && <Check className="w-4 h-4 text-teal-400" />}
                      </button>
                    ))}
                  </div>
                </PopoverContent>
              </Popover>
            </div>
          </div>

          {/* AI Detection Indicator */}
          {AiDetected && (
            <div className="flex items-center gap-2">
              <div className="flex items-center justify-center w-5 h-5 bg-teal-500 rounded-full">
                <Check className="w-3 h-3 text-white" />
              </div>
              <span className="text-slate-300 text-sm">
                Automatically detected by AI
              </span>
            </div>
          )}
        </div>

        {/* Action Buttons */}
        <div className="flex gap-3 mt-6">
          <button
            onClick={onClose}
            className="flex-1 bg-slate-800 cursor-pointer text-white text-sm font-medium px-4 py-3 rounded-lg hover:bg-slate-700 transition-colors border border-slate-700 disabled:opacity-50 disabled:cursor-not-allowed"
            disabled={isSubmitting}
          >
            Cancel
          </button>
          <button
            onClick={handleAddExpense}
            className="flex-1 bg-teal-600 text-white cursor-pointer text-sm font-medium px-4 py-3 rounded-lg hover:bg-teal-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            disabled={isSubmitting}
          >
            {isSubmitting ? "Adding..." : "Add Expense"}
          </button>
        </div>
      </div>
    </div>
  );
}