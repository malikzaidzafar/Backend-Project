import {v2 as cloudinary} from "cloudinary";
import fs from "fs"

cloudinary.config({ 
    cloud_name: 'dlvfabrnr', 
    api_key: process.env.API_KEY, 
    api_secret: process.env.API_SECRET
});
   

const uploadOnCloudinary = async (localFilePath) =>{
    try{
        if (!localFilePath) return
        const response = cloudinary.uploader.upload(localFilePath, {
            resource_type: auto
        })
        console.log("file is uploaded successfully on cloudinary ",response)
        return response;
    }
    catch(error){
        fs.unlinkSync(localFilePath);
        return null
    }
}       

export {uploadOnCloudinary}