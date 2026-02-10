
const express = require('express');
const router = express.Router();
const User = require('../models/User');

// POST /api/payment/manual-claim
// Called when user clicks "I have made the payment"
router.post('/manual-claim', async (req, res) => {
  try {
    const { userId, plan, email } = req.body;

    console.log(`[PAYMENT] Received claim for User: ${userId}, Plan: ${plan}`);

    // 1. Validate inputs
    if (!userId || !plan) {
      return res.status(400).json({ success: false, error: 'Missing userId or plan' });
    }

    const PRICES = { 
        'pro': 399, 
        'business': 699 
    };

    if (!PRICES[plan]) {
      return res.status(400).json({ success: false, error: 'Invalid plan selected' });
    }

    // 2. Find User (Try by UID first, then Email)
    let user = await User.findOne({ uid: userId });
    
    // Fallback: If user doesn't exist in DB yet (because we are using mock DB in frontend),
    // in a real app, the user would already exist via auth. 
    // Here we might return 404.
    if (!user) {
        // For development robustness, try finding by email if uid mismatch
        if (email) user = await User.findOne({ email });
        
        if (!user) {
            return res.status(404).json({ success: false, error: 'User not found in backend database' });
        }
    }

    // 3. Create Claim Record
    const newClaim = {
      plan: plan,
      amount: PRICES[plan],
      status: 'approved', // Auto-approving for instant access (Risk: User didn't actually pay)
      claimedAt: new Date()
    };

    // 4. Update User Profile
    user.plan = plan;
    user.subscriptionStatus = 'active';
    user.paymentClaims.push(newClaim);
    
    // Reset limits upon upgrade
    user.aiGenerationCount = 0;

    await user.save();

    console.log(`[PAYMENT] Success. User ${user.email} upgraded to ${plan}`);

    return res.status(200).json({ 
      success: true, 
      message: 'Plan upgraded successfully', 
      user: {
        plan: user.plan,
        subscriptionStatus: user.subscriptionStatus
      }
    });

  } catch (error) {
    console.error('[PAYMENT API ERROR]:', error);
    return res.status(500).json({ success: false, error: 'Internal Server Error' });
  }
});

module.exports = router;
