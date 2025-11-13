// client/src/App.js
import React from "react";
import { createBrowserRouter, createRoutesFromElements, RouterProvider, Route, Navigate, Outlet } from "react-router-dom";
import Navbar from "./components/Navbar";
import Home from "./pages/Home";
import BakeryList from "./pages/BakeryList";
import BakeryProducts from "./pages/BakeryProducts";
import Product from "./pages/Product";
import Customization from "./pages/Customization";
import Cart from "./pages/Cart";
import Checkout from "./pages/Checkout";
import PaymentSuccess from "./pages/PaymentSuccess"; // <-- Used for the new status page
import OrderTracker from "./pages/OrderTracker";
import OrderStatus from "./pages/OrderStatus";
import Inbox from "./pages/Inbox";
import Profile from "./pages/Profile";
import Login from "./pages/Login";
import Register from "./pages/Register";
import AdminRegister from "./pages/AdminRegister";
import AdminDashboard from "./pages/AdminDashboard";
import CustomerDashboard from "./pages/CustomerDashboard";
import AdminBakeries from "./pages/AdminBakeries";
import AdminProducts from "./pages/AdminProducts";
import AdminOrders from "./pages/AdminOrders";
import UserOrders from "./pages/UserOrders";
import { ProtectedRoute } from "./components/ProtectedRoute";

import Splash from "./pages/Splash";
import Landing from "./pages/Landing";

import "./styles/global.css";
import "./App.css";

// Root layout so Navbar is rendered for all routes and route components appear via Outlet
function AppLayout(){
    return (
        <>
            <Navbar />
            <Outlet />
        </>
    );
}

const router = createBrowserRouter(
    createRoutesFromElements(
        <>
            <Route path="/" element={<AppLayout />}>
                <Route index element={<Splash />} />
                <Route path="landing" element={<Landing />} />

                <Route path="home" element={<Home />} />
                <Route path="bakeries" element={<BakeryList />} />
                <Route path="bakery/:id" element={<BakeryProducts />} />
                <Route path="product/:id" element={<Product />} />
                <Route path="customize/:id" element={<Customization />} />
                <Route path="cart" element={<Cart />} />
                <Route path="checkout" element={<Checkout />} />
                <Route path="success" element={<PaymentSuccess />} />
                <Route path="orders" element={<OrderTracker />} />
                <Route path="order/:id" element={<OrderStatus />} />

                {/* Order status / success routes */}
                <Route path="order-status/:id" element={<PaymentSuccess />} />
                <Route path="stripe-result" element={<PaymentSuccess />} />

                <Route path="inbox" element={<Inbox />} />
                <Route path="profile" element={<Profile />} />
                <Route path="dashboard" element={<ProtectedRoute Component={CustomerDashboard} requiredRole="user" />} />
                <Route path="admin-dashboard" element={<ProtectedRoute Component={AdminDashboard} requiredRole="admin" />} />
                <Route path="admin/bakeries" element={<ProtectedRoute Component={AdminBakeries} requiredRole="admin" />} />
                <Route path="admin/products" element={<ProtectedRoute Component={AdminProducts} requiredRole="admin" />} />
                <Route path="admin/orders" element={<ProtectedRoute Component={AdminOrders} requiredRole="admin" />} />
                <Route path="my-orders" element={<ProtectedRoute Component={UserOrders} requiredRole="user" />} />
                <Route path="login" element={<Login />} />
                <Route path="register" element={<Register />} />
                <Route path="admin/register" element={<AdminRegister />} />

                {/* fallback */}
                <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
        </>
    ),
    // Opt-in early to the v7 relative splat path behavior to avoid warnings
    { future: { v7_relativeSplatPath: true } }
);

export default function App(){
    return <RouterProvider router={router} />;
}