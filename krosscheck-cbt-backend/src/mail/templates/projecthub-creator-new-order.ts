// /src/mail/templates/projecthub-creator-new-order.ts

export const projecthubCreatorNewOrderTemplate = (data: {
    name: string;
    orderId: string;
    amount: number;
    title: string;
    buyerName: string;
    yourShare: number;
    platformFee: number;
}) => `
<!DOCTYPE html>
<html>
<body>
    <h2>💰 New Order Received!</h2>
    
    <p>Hi ${data.name},</p>
    
    <p>Great news! A buyer has placed an order for your project:</p>
    
    <div style="background: #f3f4f6; padding: 16px; border-radius: 8px; margin: 16px 0;">
        <p><strong>Project:</strong> ${data.title}</p>
        <p><strong>Buyer:</strong> ${data.buyerName}</p>
        <p><strong>Order ID:</strong> #${data.orderId.slice(0, 8)}</p>
    </div>
    
    <div style="background: #d1fae5; padding: 16px; border-radius: 8px; margin: 16px 0;">
        <p><strong>💰 Payment Details</strong></p>
        <p>Total: ₦${data.amount}</p>
        <p>Platform Fee (20%): ₦${data.platformFee}</p>
        <p><strong>Your Share (80%): ₦${data.yourShare}</strong></p>
        <p style="color: #065f46; font-size: 14px;">
            ⚡ Money is held in escrow until you deliver and buyer approves.
        </p>
    </div>
    
    <p style="margin: 16px 0;">
        <a href="${process.env.FRONTEND_URL}/projecthub/orders/${data.orderId}" 
           style="background: #2563eb; color: white; padding: 12px 24px; 
                  border-radius: 8px; text-decoration: none;">
            View Order →
        </a>
    </p>
</body>
</html>
`;