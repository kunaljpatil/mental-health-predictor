# Build FastAPI 
import joblib 
import pandas as pd
from fastapi import FastAPI
from pydantic import BaseModel
from pydantic import Field
from typing import Literal
from fastapi.middleware.cors import CORSMiddleware


# Load My Random Forest Default Model using joblib 
model = joblib.load('Mental_Health_Final_Model.pkl')

top_countries = ['Other', 'Canada', 'USA', 'India', 'Australia', 'UK', 'Germany',
       'France', 'Mexico', 'Turkey']

# Object Creation Of FastAPI 
app = FastAPI()


# CORS = Cross Origin Resource Sharing = Frontend + Backend Connection 
app.add_middleware(
    CORSMiddleware,
    allow_origins=['*'],
    allow_methods=['*'],
    allow_headers=['*'],
)


# A first Pydantic Model
# Validation Apply on each input which will take from user
class StudentData(BaseModel):
    age                         : int = Field(..., ge=10, le = 100)
    gender                      : Literal['Male', 'Female']
    country                     : str
    academic_level              : Literal['Undergraduate', 'High School', 'Graduate']
    most_used_platform          : Literal['Facebook', 'LinkedIn', 'Instagram', 'Snapchat', 'Twitter',
       'YouTube', 'TikTok', 'LINE', 'KakaoTalk', 'VKontakte', 'WhatsApp',
       'WeChat']
    purpose_of_use              : Literal['Networking', 'Education', 'Entertainment', 'News']
    avg_daily_usage_hours       : float = Field(..., ge=0, le=24)
    daily_unlocks               : int = Field(..., ge=0)
    study_hours                 : float = Field(..., ge=0, le=24)
    physical_activity_hours     : float = Field(..., ge=0, le=24)
    sleep_hours_per_night       : float = Field(..., ge=0, le=24)
    stress_level                : Literal['Medium', 'Low', 'Very High', 'High']


# Validation Check of Predicted Value 
class PredictionResponse(BaseModel):
    prediction_mental_health_score : float 



@app.get('/')
def greet():
    return {'Welcome Back!!!!!!!!!!'}



@app.post('/predict')
def predict(data: StudentData):

    try:

        country_group = data.country if data.country in top_countries else "Other"
        
        input_row = pd.DataFrame([{
            'Age'                       :data.age,
            'Gender'                    :data.gender,
            'Country'                   :data.country,
            'Academic_Level'            :data.academic_level,
            'Most_Used_Platform'        :data.most_used_platform,
            'Purpose_Of_Use'            :data.purpose_of_use,
            'Avg_Daily_Usage_Hours'     :data.avg_daily_usage_hours,
            'Daily_Unlocks'             :data.daily_unlocks,
            'Study_Hours'               :data.study_hours,
            'Physical_Activity_Hours'   :data.physical_activity_hours,
            'Sleep_Hours_Per_Night'     :data.sleep_hours_per_night,
            'Stress_Level'              :data.stress_level,
            'grouped_countries'           :country_group
        }]) 

        prediction = model.predict(input_row)[0]
        return PredictionResponse(prediction_mental_health_score=round(float(prediction), 2))

    except Exception as e:
            print("--- ERROR TRACEBACK ---")
            print(e)
            raise e
   
   
   
   
   
   

   
   
   