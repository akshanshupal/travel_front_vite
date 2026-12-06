import { useEffect, useState } from "react";
import Tmodal from "@/components/utils/Tmodal";
import { Button } from "@/components/base/buttons/button";
import { Input } from "@/components/base/input/input";
import { TextArea } from "@/components/base/textarea/textarea";
import { useStoreSnackbar } from "@/store/snackbar";
import { FaCopy, FaWhatsapp } from "react-icons/fa";

const validatePhone = (value: string) => {
    const raw = String(value || "").trim();
    if (!raw) return "WhatsApp number is required";
    const digits = raw.replace(/\D/g, "");
    if (digits.length < 10 || digits.length > 15) return "Enter a valid mobile number";
    return "";
};

type Props = {
    isOpen: boolean;
    onClose: () => void;
    phone: string;
    message: string;
    header?: string;
};

export const WhatsappSendModal = ({ isOpen, onClose, phone, message, header = "Send WhatsApp" }: Props) => {
    const { showSnackbar } = useStoreSnackbar();
    const [whatsappPhone, setWhatsappPhone] = useState(phone);
    const [whatsappMessage, setWhatsappMessage] = useState(message);
    const [phoneError, setPhoneError] = useState("");

    // Sync with props every time the modal (re)opens — parent sets phone/message, then opens.
    useEffect(() => {
        if (!isOpen) return;
        setWhatsappPhone(phone || "");
        setWhatsappMessage(message || "");
        setPhoneError("");
    }, [isOpen, phone, message]);

    if (!isOpen) return null;

    const sendWhatsApp = () => {
        const error = validatePhone(whatsappPhone);
        setPhoneError(error);
        if (error) {
            showSnackbar({ title: "Invalid Number", description: error, color: "danger" });
            return;
        }
        const text = String(whatsappMessage || "").trim();
        if (!text) {
            showSnackbar({ title: "Error", description: "WhatsApp message is empty", color: "danger" });
            return;
        }
        const number = whatsappPhone.replace(/\D/g, "");
        window.open(`https://api.whatsapp.com/send?phone=${number}&text=${encodeURIComponent(text)}`, "_blank");
        onClose();
    };

    const copyMessage = async () => {
        try {
            await navigator.clipboard.writeText(String(whatsappMessage || ""));
            showSnackbar({ title: "Copied", description: "WhatsApp message copied", color: "success" });
        } catch (error: any) {
            showSnackbar({ title: "Error", description: error?.message || "Failed to copy message", color: "danger" });
        }
    };

    return (
        <Tmodal
            isOpen={isOpen}
            onClose={onClose}
            size="lg"
            header={header}
            footerActions={
                <div className="flex items-center gap-2">
                    <Button size="sm" color="secondary" iconLeading={FaCopy} onClick={copyMessage}>
                        Copy Message
                    </Button>
                    <Button size="sm" color="primary" iconLeading={FaWhatsapp} onClick={sendWhatsApp}>
                        Send WhatsApp
                    </Button>
                </div>
            }
            content={
                <div className="space-y-4">
                    <Input
                        label="WhatsApp Number"
                        value={whatsappPhone}
                        onChange={(value) => {
                            setWhatsappPhone(String(value));
                            if (phoneError) setPhoneError(validatePhone(String(value)));
                        }}
                        isInvalid={Boolean(phoneError)}
                        hint={phoneError || "You can edit the number before sending."}
                    />
                    <TextArea label="Message Preview" value={whatsappMessage} onChange={(value) => setWhatsappMessage(String(value))} rows={10} />
                </div>
            }
        />
    );
};
