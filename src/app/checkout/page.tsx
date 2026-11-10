'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { OrderService, PaymentService } from '@/services';
import { loadRazorpay } from '@/lib/razorpayCheckout';
import { ShippingAddress, OrderItem } from '@/types';
import {
  ShieldCheck,
  Truck,
  CreditCard,
  Building2,
  CalendarCheck,
  CheckCircle2,
  Lock,
  ArrowRight,
  ArrowLeft,
  AlertCircle,
  FileCheck,
} from 'lucide-react';

export default function CheckoutPage() {
  const router = useRouter();
  const { cart, subtotal, deliveryFee, tax, discount, total, clearCart } = useCart();
  const { user } = useAuth();
  const { showToast } = useToast();

  const hasRentalItems = cart.some((i) => i.orderType === 'rent');

  // Form State
  const [formData, setFormData] = useState({
    fullName: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    hospitalReferral: '',
    addressLine1: '',
    addressLine2: '',
    city: '',
    state: '',
    postalCode: '',
    landmark: '',
    floorNumber: '',
    hasElevator: true,
    rentalStartDate: new Date().toISOString().split('T')[0],
    emergencyContactName: '',
    emergencyContactPhone: '',
    paymentMethod: 'UPI' as 'UPI' | 'Card' | 'COD' | 'NetBanking',
    agreedToTerms: false,
    patientNotes: '',
    gstNumber: '',
  });

  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const { name, value, type } = e.target;
    if (type === 'checkbox') {
      const checked = (e.target as HTMLInputElement).checked;
      setFormData((prev) => ({ ...prev, [name]: checked }));
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!user) {
      showToast('Please sign in to place your order', 'error');
      router.push(`/auth/signin?redirect=/checkout`);
      return;
    }

    if (cart.length === 0) {
      showToast('Your cart is empty', 'error');
      return;
    }

    if (!formData.agreedToTerms) {
      showToast('Please agree to the medical rental and delivery terms', 'error');
      return;
    }

    setIsSubmitting(true);

    const isCOD = formData.paymentMethod === 'COD';

    try {
      const shippingAddress: ShippingAddress = {
        id: `addr-${Date.now()}`,
        fullName: formData.fullName,
        phone: formData.phone,
        addressLine1: formData.addressLine1,
        addressLine2: formData.addressLine2,
        city: formData.city,
        state: formData.state,
        postalCode: formData.postalCode,
        landmark: formData.landmark,
        isDefault: true,
      };

      const orderItems: OrderItem[] = cart.map((c) => ({
        productId: c.productId,
        productName: c.product.name,
        productImage: c.product.images[0]?.url || '',
        orderType: c.orderType,
        rentalDuration: c.rentalDuration,
        quantity: c.quantity,
        unitPrice: c.unitPrice,
        totalPrice: c.unitPrice * c.quantity,
      }));

      const hasBuyItems = cart.some((i) => i.orderType === 'buy');
      const orderType: 'purchase' | 'rental' | 'mixed' =
        hasRentalItems && hasBuyItems ? 'mixed' : hasRentalItems ? 'rental' : 'purchase';

      // Online payments start Pending and are settled only after Razorpay
      // verifies the signature. COD is confirmed immediately (pay on delivery).
      const newOrder = await OrderService.create({
        customerId: user.id,
        customerName: formData.fullName,
        customerEmail: formData.email,
        customerPhone: formData.phone,
        items: orderItems,
        orderType,
        subtotal,
        discount,
        tax,
        deliveryFee,
        total,
        totalAmount: total,
        status: isCOD ? 'Confirmed' : 'Pending',
        paymentStatus: 'Pending',
        paymentMethod: formData.paymentMethod,
        shippingAddress,
        billingAddress: shippingAddress,
        rentalStartDate: hasRentalItems ? formData.rentalStartDate : undefined,
        customerGstIn: formData.gstNumber.trim() || undefined,
        notes: `${formData.patientNotes} (Floor: ${formData.floorNumber}, Elevator: ${
          formData.hasElevator ? 'Yes' : 'No'
        })`,
      });

      // Cash / pay-on-delivery: no online payment step.
      if (isCOD) {
        clearCart();
        showToast('Order confirmed successfully!', 'success');
        router.push(`/order-success/${newOrder.id}`);
        return;
      }

      // Online payment via Razorpay Checkout.
      const rzp = await PaymentService.createRazorpayOrder(newOrder.id);
      const Razorpay = await loadRazorpay();

      const instance = new Razorpay({
        key: rzp.keyId,
        amount: rzp.amount,
        currency: rzp.currency,
        name: 'Zimedcare Medical',
        description: `Order ${rzp.orderNumber}`,
        order_id: rzp.razorpayOrderId,
        prefill: rzp.prefill,
        notes: { orderId: newOrder.id },
        theme: { color: '#0d9488' },
        handler: async (response) => {
          try {
            await PaymentService.verify({
              orderId: newOrder.id,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });
            clearCart();
            showToast('Payment successful! Order confirmed.', 'success');
          } catch (verifyErr) {
            console.error(verifyErr);
            // Payment likely captured; the webhook will reconcile. Don't block the user.
            clearCart();
            showToast('Payment received — confirming your order shortly.', 'info');
          } finally {
            router.push(`/order-success/${newOrder.id}`);
          }
        },
        modal: {
          ondismiss: () => {
            setIsSubmitting(false);
            showToast('Payment cancelled. Your order is saved as pending.', 'info');
          },
        },
      });

      instance.open();
    } catch (err) {
      console.error(err);
      showToast('Failed to place order. Please try again.', 'error');
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Header />

      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 w-full">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-xs text-slate-500 mb-4">
          <Link href="/cart" className="hover:text-teal-700">Cart</Link>
          <span>/</span>
          <span className="font-semibold text-slate-900">Patient Checkout</span>
        </div>

        <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight mb-8 flex items-center gap-2">
          <Lock className="w-6 h-6 text-teal-700" />
          Secure Medical Equipment Checkout
        </h1>

        {cart.length === 0 ? (
          <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center max-w-md mx-auto shadow-xs">
            <h2 className="text-lg font-bold text-slate-900 mb-2">No items to checkout</h2>
            <Link
              href="/shop"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-teal-600 text-white font-bold text-xs"
            >
              Return to Catalog
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmitOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Column: Form Steps */}
            <div className="lg:col-span-8 space-y-6">
              {/* Step 1: Customer & Referral Info */}
              <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-4">
                <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
                  <div className="w-7 h-7 rounded-lg bg-teal-600 text-white font-black text-xs flex items-center justify-center">
                    1
                  </div>
                  <h2 className="text-base font-bold text-slate-900">
                    Patient &amp; Primary Caregiver Information
                  </h2>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      name="fullName"
                      required
                      value={formData.fullName}
                      onChange={handleInputChange}
                      className="w-full px-3.5 py-2.5 text-xs rounded-xl bg-slate-50 border border-slate-300 focus:bg-white focus:border-teal-600 outline-hidden font-medium"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Phone Number (For Delivery Confirmation) *
                    </label>
                    <input
                      type="tel"
                      name="phone"
                      required
                      value={formData.phone}
                      onChange={handleInputChange}
                      className="w-full px-3.5 py-2.5 text-xs rounded-xl bg-slate-50 border border-slate-300 focus:bg-white focus:border-teal-600 outline-hidden font-medium"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Email Address
                    </label>
                    <input
                      type="email"
                      name="email"
                      value={formData.email}
                      onChange={handleInputChange}
                      className="w-full px-3.5 py-2.5 text-xs rounded-xl bg-slate-50 border border-slate-300 focus:bg-white focus:border-teal-600 outline-hidden font-medium"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Hospital / Referring Physician (Optional)
                    </label>
                    <input
                      type="text"
                      name="hospitalReferral"
                      value={formData.hospitalReferral}
                      onChange={handleInputChange}
                      placeholder="e.g. Manipal Hospital / Dr. Sharma"
                      className="w-full px-3.5 py-2.5 text-xs rounded-xl bg-slate-50 border border-slate-300 focus:bg-white focus:border-teal-600 outline-hidden font-medium"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      GST Number <span className="font-normal text-slate-400">(Optional)</span>
                    </label>
                    <input
                      type="text"
                      name="gstNumber"
                      value={formData.gstNumber}
                      onChange={handleInputChange}
                      placeholder="e.g. 29ABCDE1234F1Z5"
                      className="w-full px-3.5 py-2.5 text-xs rounded-xl bg-slate-50 border border-slate-300 focus:bg-white focus:border-teal-600 outline-hidden font-medium uppercase"
                    />
                  </div>
                </div>
              </div>

              {/* Step 2: Delivery & Floor Logistics */}
              <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-4">
                <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
                  <div className="w-7 h-7 rounded-lg bg-teal-600 text-white font-black text-xs flex items-center justify-center">
                    2
                  </div>
                  <h2 className="text-base font-bold text-slate-900">
                    Delivery Address &amp; Biomedical Assembly Logistics
                  </h2>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      House / Flat / Ward / Street Address *
                    </label>
                    <input
                      type="text"
                      name="addressLine1"
                      required
                      value={formData.addressLine1}
                      onChange={handleInputChange}
                      className="w-full px-3.5 py-2.5 text-xs rounded-xl bg-slate-50 border border-slate-300 focus:bg-white focus:border-teal-600 outline-hidden font-medium"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Area / Colony / Landmark
                    </label>
                    <input
                      type="text"
                      name="landmark"
                      value={formData.landmark}
                      onChange={handleInputChange}
                      className="w-full px-3.5 py-2.5 text-xs rounded-xl bg-slate-50 border border-slate-300 focus:bg-white focus:border-teal-600 outline-hidden font-medium"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Postal Code (PIN) *
                    </label>
                    <input
                      type="text"
                      name="postalCode"
                      required
                      maxLength={6}
                      value={formData.postalCode}
                      onChange={handleInputChange}
                      className="w-full px-3.5 py-2.5 text-xs rounded-xl bg-slate-50 border border-slate-300 focus:bg-white focus:border-teal-600 outline-hidden font-medium"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">City *</label>
                    <input
                      type="text"
                      name="city"
                      required
                      value={formData.city}
                      onChange={handleInputChange}
                      className="w-full px-3.5 py-2.5 text-xs rounded-xl bg-slate-50 border border-slate-300 focus:bg-white focus:border-teal-600 outline-hidden font-medium"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">State *</label>
                    <input
                      type="text"
                      name="state"
                      required
                      value={formData.state}
                      onChange={handleInputChange}
                      className="w-full px-3.5 py-2.5 text-xs rounded-xl bg-slate-50 border border-slate-300 focus:bg-white focus:border-teal-600 outline-hidden font-medium"
                    />
                  </div>

                  {/* Floor & Elevator details for hospital beds */}
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Floor Number (for Bed assembly)
                    </label>
                    <input
                      type="text"
                      name="floorNumber"
                      value={formData.floorNumber}
                      onChange={handleInputChange}
                      placeholder="e.g. Ground / 2nd Floor"
                      className="w-full px-3.5 py-2.5 text-xs rounded-xl bg-slate-50 border border-slate-300 focus:bg-white focus:border-teal-600 outline-hidden font-medium"
                    />
                  </div>

                  <div className="flex items-center pt-5">
                    <label className="flex items-center gap-2.5 text-xs text-slate-800 font-semibold cursor-pointer select-none">
                      <input
                        type="checkbox"
                        name="hasElevator"
                        checked={formData.hasElevator}
                        onChange={handleInputChange}
                        className="rounded border-slate-300 text-teal-600 focus:ring-teal-500 w-4 h-4"
                      />
                      <span>Building has working elevator suitable for equipment</span>
                    </label>
                  </div>
                </div>
              </div>

              {/* Step 3: Rental Specifics (if any rental item present) */}
              {hasRentalItems && (
                <div className="bg-teal-50/50 rounded-3xl border border-teal-200/80 p-6 shadow-xs space-y-4">
                  <div className="flex items-center gap-2 pb-3 border-b border-teal-100">
                    <div className="w-7 h-7 rounded-lg bg-teal-700 text-white font-black text-xs flex items-center justify-center">
                      3
                    </div>
                    <h2 className="text-base font-bold text-teal-950">
                      Rental Schedule &amp; Emergency Contact
                    </h2>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-teal-900 mb-1">
                        Preferred Rental Setup Date *
                      </label>
                      <input
                        type="date"
                        name="rentalStartDate"
                        required
                        value={formData.rentalStartDate}
                        onChange={handleInputChange}
                        className="w-full px-3.5 py-2.5 text-xs rounded-xl bg-white border border-teal-200 focus:border-teal-600 outline-hidden font-medium"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-teal-900 mb-1">
                        Secondary / Emergency Contact Name *
                      </label>
                      <input
                        type="text"
                        name="emergencyContactName"
                        required
                        value={formData.emergencyContactName}
                        onChange={handleInputChange}
                        className="w-full px-3.5 py-2.5 text-xs rounded-xl bg-white border border-teal-200 focus:border-teal-600 outline-hidden font-medium"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-teal-900 mb-1">
                        Emergency Contact Phone *
                      </label>
                      <input
                        type="tel"
                        name="emergencyContactPhone"
                        required
                        value={formData.emergencyContactPhone}
                        onChange={handleInputChange}
                        className="w-full px-3.5 py-2.5 text-xs rounded-xl bg-white border border-teal-200 focus:border-teal-600 outline-hidden font-medium"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-teal-900 mb-1">
                        Patient Setup Instructions
                      </label>
                      <input
                        type="text"
                        name="patientNotes"
                        value={formData.patientNotes}
                        onChange={handleInputChange}
                        placeholder="e.g. Near window, extra extension cord needed..."
                        className="w-full px-3.5 py-2.5 text-xs rounded-xl bg-white border border-teal-200 focus:border-teal-600 outline-hidden font-medium"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Step 4: Payment Method */}
              <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-4">
                <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
                  <div className="w-7 h-7 rounded-lg bg-teal-600 text-white font-black text-xs flex items-center justify-center">
                    4
                  </div>
                  <h2 className="text-base font-bold text-slate-900">
                    Payment Method &amp; Security
                  </h2>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {[
                    {
                      id: 'UPI',
                      title: 'Instant UPI / QR Code',
                      desc: 'Google Pay, PhonePe, Paytm, or BHIM',
                    },
                    {
                      id: 'Card',
                      title: 'Debit / Credit Card',
                      desc: 'Visa, MasterCard, RuPay, Amex',
                    },
                    {
                      id: 'NetBanking',
                      title: 'Net Banking / NEFT',
                      desc: 'HDFC, ICICI, SBI, Axis & all major banks',
                    },
                    {
                      id: 'COD',
                      title: 'Pay on Delivery / Installation',
                      desc: 'Pay technician via cash/UPI upon demonstration',
                    },
                  ].map((pm) => (
                    <label
                      key={pm.id}
                      className={`flex items-start gap-3 p-4 rounded-2xl border cursor-pointer transition-all ${
                        formData.paymentMethod === pm.id
                          ? 'border-teal-600 bg-teal-50/50 ring-2 ring-teal-600/15'
                          : 'border-slate-200 hover:border-slate-300 bg-white'
                      }`}
                    >
                      <input
                        type="radio"
                        name="paymentMethod"
                        value={pm.id}
                        checked={formData.paymentMethod === pm.id}
                        onChange={handleInputChange}
                        className="mt-1 text-teal-600 focus:ring-teal-500"
                      />
                      <div>
                        <div className="text-xs font-bold text-slate-900">{pm.title}</div>
                        <div className="text-[11px] text-slate-500 mt-0.5">{pm.desc}</div>
                      </div>
                    </label>
                  ))}
                </div>

                {/* Terms Agreement Checkbox */}
                <div className="pt-4 border-t border-slate-100">
                  <label className="flex items-start gap-2.5 text-xs text-slate-700 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      name="agreedToTerms"
                      required
                      checked={formData.agreedToTerms}
                      onChange={handleInputChange}
                      className="mt-0.5 rounded border-slate-300 text-teal-600 focus:ring-teal-500 w-4 h-4"
                    />
                    <span>
                      I acknowledge and accept the <strong>Zimedcare Medical Rental Agreement</strong>,
                      sterilization protocols, and understand security deposits are fully refunded upon equipment
                      return and inspection.
                    </span>
                  </label>
                </div>
              </div>
            </div>

            {/* Right Column: Order Review Summary */}
            <div className="lg:col-span-4 space-y-4">
              <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-4">
                <h3 className="text-base font-bold text-slate-900 pb-3 border-b border-slate-100">
                  Equipment Order Summary
                </h3>

                {/* Items preview list */}
                <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
                  {cart.map((item) => (
                    <div key={item.id} className="flex items-center justify-between text-xs gap-3">
                      <div className="min-w-0">
                        <div className="font-bold text-slate-900 truncate">{item.product.name}</div>
                        <div className="text-[11px] text-slate-500">
                          {item.orderType === 'rent' ? `Rent (${item.rentalDuration})` : 'Buy'} × {item.quantity}
                        </div>
                      </div>
                      <span className="font-bold text-slate-900 shrink-0">
                        ₹{(item.unitPrice * item.quantity).toLocaleString('en-IN')}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Totals */}
                <div className="pt-3 border-t border-slate-100 space-y-2 text-xs text-slate-600">
                  <div className="flex justify-between">
                    <span>Subtotal:</span>
                    <span className="font-bold text-slate-900">₹{subtotal.toLocaleString('en-IN')}</span>
                  </div>

                  {discount > 0 && (
                    <div className="flex justify-between text-emerald-700 font-bold">
                      <span>Discount:</span>
                      <span>-₹{discount.toLocaleString('en-IN')}</span>
                    </div>
                  )}

                  <div className="flex justify-between text-base font-black text-slate-900 pt-3 border-t border-slate-200">
                    <span>Grand Total:</span>
                    <div className="text-right">
                      <span>₹{total.toLocaleString('en-IN')}</span>
                    </div>
                  </div>
                </div>

                {/* Submit Button */}
                <div className="pt-2">
                  <button
                    type="submit"
                    id="place-order-submit-btn"
                    disabled={isSubmitting}
                    className="w-full py-3.5 px-6 rounded-2xl bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white font-black text-sm text-center transition-all flex items-center justify-center gap-2 shadow-lg shadow-teal-600/25"
                  >
                    {isSubmitting ? (
                      <span>Processing…</span>
                    ) : (
                      <>
                        <ShieldCheck className="w-4 h-4" />
                        {formData.paymentMethod === 'COD' ? 'Confirm & Place Order' : 'Pay Securely'} • ₹
                        {total.toLocaleString('en-IN')}
                      </>
                    )}
                  </button>
                </div>

                <div className="text-center pt-2">
                  <span className="text-[11px] text-slate-400 flex items-center justify-center gap-1">
                    <Lock className="w-3 h-3 text-slate-400" /> 256-Bit SSL Encrypted Healthcare Checkout
                  </span>
                </div>
              </div>
            </div>
          </form>
        )}
      </main>

      <Footer />
    </div>
  );
}
