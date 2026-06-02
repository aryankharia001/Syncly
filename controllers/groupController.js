import express from 'express';
import { Group } from '../models/groupModel.js';

export const getGroups = async (req, res) => {
    try {
        const resp = await Group.find();

        res.status(200).json({
            data:resp
        })
    } catch (err) {
        console.log(err);
        res.status(400).json({
            message: "Failed to load groups"
        })
    }
}

export const createGroups = async (req, res) => {
    try {
        const { title } = req.body;

        console.log("Req : ", req.body);
        
        const resp = await Group.create({
            title: title
        });

        res.status(200).json({
            data:resp
        })
    } catch (err) {
        console.log(err);
        res.status(400).json({
            message: "Failed to load groups"
        })
    }
}