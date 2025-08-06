// 📁 File: api/controllers/payment.controller.js
const SSLCommerzPayment = require('sslcommerz-lts');
const { getCollections, getObjectId } = require('../../config/db');

const store_id = process.env.SSLCOMMERZ_STORE_ID;
const store_passwd = process.env.SSLCOMMERZ_STORE_PASS;
const is_live = false; // false for sandbox/test mode

exports.initiatePayment = async (req, res) => {
    const { cartItems, totalAmount } = req.body;
    const { email } = req.decoded;
    const { usersCollection } = getCollections();
    const user = await usersCollection.findOne({ email });

    const transactionId = new getObjectId().toString();

    const data = {
        total_amount: totalAmount,
        currency: 'BDT',
        tran_id: transactionId,
        success_url: `${process.env.BACKEND_LIVE_URL}/api/payment/success/${transactionId}`,
        fail_url: `${process.env.BACKEND_LIVE_URL}/api/payment/fail/${transactionId}`,
        cancel_url: `${process.env.BACKEND_LIVE_URL}/api/payment/cancel/${transactionId}`,
        ipn_url: '/ipn',
        shipping_method: 'Courier',
        product_name: cartItems.map(item => item.name).join(', '),
        product_category: 'Goods',
        product_profile: 'general',
        cus_name: user.name,
        cus_email: user.email,
        cus_add1: 'N/A',
        cus_city: 'N/A',
        cus_postcode: 'N/A',
        cus_country: 'Bangladesh',
        cus_phone: 'N/A',
    };

    const sslcz = new SSLCommerzPayment(store_id, store_passwd, is_live);
    sslcz.init(data).then(apiResponse => {
        let GatewayPageURL = apiResponse.GatewayPageURL;
        res.send({ url: GatewayPageURL });
    });
};