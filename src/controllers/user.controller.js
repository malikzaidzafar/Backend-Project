import { ApiError } from "../utils/ApiError.js";
import { ApiResponse } from "../utils/ApiResponse.js";
import { asyncHandler } from "../utils/asyncHandler.js"
import { uploadOnCloudinary } from "../utils/cloudinary.js";
import { User } from './../models/user.model.js';

const registerUser = asyncHandler (async (req,res) =>{
    // console.log(req.body)
    const {fullName,email,password,username} = req.body;
    // console.log("fullName : " , fullName)
    if(
        [fullName, email, username, password].some((field)=>field?.trim()=== "")
    ){
        throw new ApiError(400, "all fields are required")
    }

    const existedUser =await User.findOne({
        $or : [{ username } , { email } ]
    })

    if(existedUser){
        throw new ApiError(409, "user already exists")
    }

    const avatarLocalPath = req.files?.avatar[0]?.path;
    const coverImageLocalPath = req.files?.coverImage?.[0]?.path;

    if(!avatarLocalPath ){
        throw new ApiError(400, "avatar also needed in local files");
    }
    
    const avatar = await uploadOnCloudinary(avatarLocalPath)
    let coverImage = "";
    if(coverImageLocalPath){
        const uploadedCover = await uploadOnCloudinary(coverImageLocalPath);
        if(uploadedCover){
            coverImage= uploadedCover.url;
        }
    }
    
    if(!avatar){
        throw new ApiError(400, "avatar also needed on cloduinary");
    }

    const user = await User.create({
        fullName,
        avatar: avatar.url,
        coverImage,
        email,
        password,
        username: username.toLowerCase()
    })

    const createdUser = await  User.findById(user._id).select(
        "-password -refreshToken"
    )

    if(!createdUser){
        throw new ApiError(500, "something went wrong while creating user");
    }

    return res.status(201, res.json(
        new ApiResponse(200, createdUser, "user created successfully")
    ))

})

export { registerUser };